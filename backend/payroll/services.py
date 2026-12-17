import ast
import operator
import re
from decimal import ROUND_HALF_UP, Decimal, DecimalException

from django.core.exceptions import ValidationError

from .models import SalaryRule


def calculate_salary_rules(salary_structure, base_salary):
    # Convert the salary to Decimal for accurate money calculations
    base_salary = Decimal(str(base_salary)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )

    # Load active rules in their configured execution order
    rules = SalaryRule.objects.filter(
        salary_structure=salary_structure,
        is_active=True,
    ).order_by("sequence", "id")

    results = {}
    calculated_values = {}

    # Calculate each salary rule in sequence
    for rule in rules:
        amount = Decimal("0.00")

        # Fixed rules use their configured amount
        if rule.calculation_type == SalaryRule.CalculationType.FIXED:
            amount = rule.amount or Decimal("0.00")

        # Percentage rules use their configured base rule
        elif rule.calculation_type == SalaryRule.CalculationType.PERCENTAGE:
            if not rule.based_on:
                raise ValidationError(
                    f"Salary rule {rule.code} requires a based_on value."
                )

            base_value = get_rule_value(
                rule.based_on,
                base_salary,
                calculated_values,
            )

            amount = (base_value * (rule.percentage or Decimal("0.00"))) / Decimal(100)

        # Formula rules use previously calculated rule values
        elif rule.calculation_type == SalaryRule.CalculationType.FORMULA:
            if not rule.formula:
                raise ValidationError(f"Salary rule {rule.code} requires a formula.")

            try:
                amount = calculate_formula(rule.formula, base_salary, calculated_values)
            except ValidationError as exc:
                raise ValidationError(
                    f"Salary rule {rule.code}: {exc.messages[0]}"
                ) from exc

        # Round every salary rule to two decimal places
        amount = amount.quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP,
        )

        # Store the result using the salary rule code
        calculated_values[rule.code] = amount

        results[rule.code] = {
            "rule": rule,
            "amount": amount,
        }

    return results


def get_rule_value(rule_code, base_salary, calculated_values):
    if rule_code == "BASE_SALARY" or (
        rule_code == "BASIC" and rule_code not in calculated_values
    ):
        return base_salary
    if rule_code not in calculated_values:
        raise ValidationError(f"Salary rule {rule_code} has not been calculated yet.")
    return calculated_values[rule_code]


OPERATIONS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
}


def calculate_formula(formula, base_salary, calculated_values):
    expression = formula.strip()
    if len(expression) > 1024 or not re.fullmatch(r"[A-Za-z0-9._ +*/()-]+", expression):
        raise ValidationError("Invalid formula length or characters.")

    def evaluate(node):
        if isinstance(node, ast.Name):
            return get_rule_value(node.id, base_salary, calculated_values)
        if isinstance(node, ast.Constant):
            # Read the original decimal digits without a float conversion.
            literal = ast.get_source_segment(expression, node)
            if re.fullmatch(r"(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)", literal):
                return Decimal(literal)
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
            value = evaluate(node.operand)
            return -value if isinstance(node.op, ast.USub) else value
        if isinstance(node, ast.BinOp) and type(node.op) in OPERATIONS:
            return OPERATIONS[type(node.op)](evaluate(node.left), evaluate(node.right))
        raise ValidationError("Use only rule codes, numbers and arithmetic operators.")

    try:
        result = evaluate(ast.parse(expression, mode="eval").body)
        return result.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    except (SyntaxError, DecimalException, ValueError, RecursionError) as exc:
        raise ValidationError("Invalid salary rule formula.") from exc
