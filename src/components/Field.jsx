// Etiket + ipucu + hata mesajı + kontrolü birbirine doğru bağlayan form alanı.
// children bir fonksiyondur ve erişilebilirlik özelliklerini (id, aria-*) alır:
//   <Field id="eposta" label="E-posta">{(p) => <input {...p} type="email" />}</Field>
export default function Field({ id, label, hint, error, required, children }) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="req" aria-hidden="true">
            {' '}*
          </span>
        )}
      </label>
      {hint && (
        <p className="field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {children({
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? 'true' : undefined,
        'aria-required': required ? 'true' : undefined,
      })}
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
