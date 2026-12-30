// Local stand-in for the platform's actionFields macro: gives each form
// input its field name attribute, e.g. FIELDS.signIn.email -> {name: "email"}.

type FieldProps = { name: string };
type FieldsMap = Record<string, Record<string, FieldProps>>;

export function actionFields<T>(): FieldsMap {
  return new Proxy({} as FieldsMap, {
    get(_target, _action: string) {
      return new Proxy({} as Record<string, FieldProps>, {
        get(_t, field: string) {
          return { name: field };
        },
      });
    },
  });
}
