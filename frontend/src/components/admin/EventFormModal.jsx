import { useState } from 'react';
import { Check, LoaderCircle, Plus } from 'lucide-react';
import useAdminAction from '../../hooks/useAdminAction.js';
import Dialog from '../Dialog.jsx';
import { eventTextFields, initialEventValues, normalizeEventCode, readEventForm } from './eventFormValues.js';

const fields = [
  ...eventTextFields,
  { name: 'eventDate', label: 'Event date and time', type: 'datetime-local' },
  { name: 'ticketPrice', label: 'Ticket price', type: 'number', min: 0, step: '0.01', placeholder: '0.00' },
  { name: 'seatsAvailable', label: 'Seats available', type: 'number', min: 0, step: 1, placeholder: '0' },
];
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_', ' ');

export default function EventFormModal({ event, onSave, onClose }) {
  const editing = Boolean(event);
  const [values, setValues] = useState(() => initialEventValues(event));
  const [errors, setErrors] = useState({});
  const { pending, error, submit, clearError } = useAdminAction(onSave);
  const codePreview = normalizeEventCode(values.eventCode);
  const SubmitIcon = editing ? Check : Plus;

  function handleChange({ target: { name, value } }) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    clearError();
  }

  function handleSubmit(submission) {
    submission.preventDefault();
    const { details, errors: validation } = readEventForm(values, event);
    setErrors(validation);
    const firstInvalid = Object.keys(validation)[0];
    if (firstInvalid) {
      submission.currentTarget.elements.namedItem(firstInvalid)?.focus();
      return;
    }
    submit(details);
  }

  return (
    <Dialog title={editing ? 'Edit event' : 'Create event'} onClose={onClose} pending={pending}>
      <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        {error && <p className="action-error" role="alert">{error}</p>}
        <fieldset className="grid min-w-0 gap-x-3 gap-y-3 sm:grid-cols-2" disabled={pending}>
          {fields.map(({ name, label, ...input }) => {
            const id = 'admin-' + name;
            const help = name === 'eventDate' ? 'Times entered in ' + timezone + '.'
              : name === 'eventCode' && codePreview ? 'Saved as ' + codePreview : '';

            return (
              <div key={name} className={name === 'eventDate' ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
                <label className="mb-1.5 block text-sm font-bold" htmlFor={id}>{label}</label>
                <input {...input} className="auth-input" id={id} name={name} value={values[name]}
                  required onChange={handleChange} aria-invalid={Boolean(errors[name])}
                  aria-describedby={errors[name] || help ? id + '-hint' : undefined} />
                {(errors[name] || help) && (
                  <p id={id + '-hint'} className={'mt-1 text-xs ' + (errors[name] ? 'text-danger' : 'text-muted')}>
                    {errors[name] || help}
                  </p>
                )}
              </div>
            );
          })}
        </fieldset>
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="button button-secondary" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={pending}>
            {pending ? <LoaderCircle className="animate-spin" size={17} aria-hidden="true" /> : <SubmitIcon size={17} aria-hidden="true" />}
            {pending ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
