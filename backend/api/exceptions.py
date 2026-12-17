from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.exceptions import ValidationError
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    if isinstance(exc, DjangoValidationError):
        exc = ValidationError({"detail": " ".join(exc.messages)})

    response = exception_handler(exc, context)

    # Customize permission-denied responses
    if response is not None and response.status_code == 403:
        response.data = {
            "detail": "Your current role does not have permission to access this resource."
        }

    # Return the response unchanged for other errors
    return response
