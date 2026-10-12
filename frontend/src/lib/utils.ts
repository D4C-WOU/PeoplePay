/**
 * Small utility for combining Tailwind CSS class names.
 *
 * Base UI supports both regular class-name strings and callbacks that
 * receive component state. This helper supports both forms so components
 * can add their default classes without losing state-dependent styling.
 */

type ClassValue = string | false | null | undefined;

type StatefulClassName<State> = (
  state: State,
) => string | undefined;

/**
 * Regular calls return a string:
 * cn("flex", isActive && "bg-primary")
 */
export function cn(...classes: ClassValue[]): string;

/**
 * Calls containing a Base UI class-name callback return a callback that
 * combines the default classes with the classes produced for that state.
 */
export function cn<State>(
  ...classes: Array<ClassValue | StatefulClassName<State>>
): string | StatefulClassName<State>;

/**
 * Implementation shared by both overloads.
 */
export function cn<State>(
  ...classes: Array<ClassValue | StatefulClassName<State>>
): string | StatefulClassName<State> {
  const hasStateCallback = classes.some(
    (className) => typeof className === "function",
  );

  // Keep Base UI's state callback intact and combine its result with
  // the static classes when the component evaluates its current state.
  if (hasStateCallback) {
    return (state: State) =>
      classes
        .map((className) =>
          typeof className === "function"
            ? className(state)
            : className,
        )
        .filter(
          (className): className is string =>
            typeof className === "string" && className.length > 0,
        )
        .join(" ");
  }

  // Most application components use regular strings and conditional classes.
  return classes
    .filter(
      (className): className is string =>
        typeof className === "string" && className.length > 0,
    )
    .join(" ");
}