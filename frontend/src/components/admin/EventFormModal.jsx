import { useState } from 'react';
import { Check, LoaderCircle, Plus } from 'lucide-react';
import useAdminAction from '../../hooks/useAdminAction.js';
import Dialog from '../Dialog.jsx';
import EventPoster from '../EventPoster.jsx';
import {
  artistFields, eventTextFields, imagePreviewUrl, initialEventValues, normalizeEventCode,
  readEventForm, registrationFields,
} from './eventFormValues.js';

const fields = [
  ...eventTextFields,
  { name: 'eventDate', label: 'Event date and time', type: 'datetime-local' },
  { name: 'ticketPrice', label: 'Ticket price', type: 'number', min: 0, step: '0.01', placeholder: '0.00' },
  { name: 'seatsAvailable', label: 'Seats available', type: 'number', min: 0, step: 1, placeholder: '0' },
];
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_', ' ');

function EventField({ field, value, error, help, onChange, children }) {
  const { name, label, multiline, ...input } = field;
  const Control = multiline ? 'textarea' : 'input';
  const id = 'admin-' + name;

  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-sm font-bold" htmlFor={id}>{label}</label>
      <Control {...input} className={multiline ? 'auth-input min-h-24 py-2' : 'auth-input'}
        id={id} name={name} value={value} onChange={onChange} aria-invalid={Boolean(error)}
        aria-describedby={error || help ? id + '-hint' : undefined} />
      {(error || help) && (
        <p id={id + '-hint'} className={'mt-1 text-xs ' + (error ? 'text-danger' : 'text-muted')}>
          {error || help}
        </p>
      )}
      {children}
    </div>
  );
}

export default function EventFormModal({ event, onSave, onClose }) {
  const editing = Boolean(event);
  const [values, setValues] = useState(() => initialEventValues(event));
  const [errors, setErrors] = useState({});
  const { pending, error, submit, clearError } = useAdminAction(onSave);
  const codePreview = normalizeEventCode(values.eventCode);
  const posterUrl = imagePreviewUrl(values.imageUrl);
  const SubmitIcon = editing ? Check : Plus;

  function handleChange({ target: { name, value, checked, type } }) {
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    setErrors((previous) => {
      const next = { ...previous, [name]: undefined };
      if (name === 'eventDate' || registrationFields.some((field) => field.name === name)) {
        for (const field of registrationFields) delete next[field.name];
      }
      return next;
    });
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

  function renderField(field, help, children) {
    return <EventField key={field.name} field={field} value={values[field.name]} error={errors[field.name]}
      onChange={handleChange} help={help}>{children}</EventField>;
  }

  return (
    <Dialog title={editing ? 'Edit event' : 'Create event'} onClose={onClose} pending={pending} wide>
      <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        {error && <p className="action-error" role="alert">{error}</p>}
        <fieldset className="grid min-w-0 gap-x-3 gap-y-3 sm:grid-cols-2" disabled={pending}>
          {fields.map((field) => renderField({ ...field, required: true },
            field.name === 'eventDate' ? 'Times entered in ' + timezone + '.'
              : field.name === 'eventCode' && codePreview ? 'Saved as ' + codePreview : ''))}
        </fieldset>
        <fieldset className="min-w-0 space-y-3" disabled={pending}>
          <legend className="mb-2 text-sm font-bold">Event presentation <span className="font-normal text-muted">(optional)</span></legend>
          {renderField({ name: 'description', label: 'Description', multiline: true })}
          {renderField({ name: 'imageUrl', label: 'Poster image URL', type: 'url' }, undefined, posterUrl && (
            <figure aria-label="Poster preview" className="mt-2 w-16">
              <EventPoster event={{ category: values.category, imageUrl: posterUrl }}
                className="aspect-[3/4] w-full rounded-lg" eager />
            </figure>
          ))}
          <label className="flex items-center gap-2 text-sm font-bold">
            <input name="isFeatured" type="checkbox" checked={values.isFeatured} onChange={handleChange} />
            Promote in Hero Banner
          </label>
        </fieldset>
        <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2" disabled={pending}>
          <legend className="mb-2 text-sm font-bold">Lead Performer / Artist <span className="font-normal text-muted">(optional)</span></legend>
          {artistFields.map((field) => renderField(field))}
        </fieldset>
        <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2" disabled={pending}>
          <legend className="mb-2 text-sm font-bold">Registration window <span className="font-normal text-muted">(optional)</span></legend>
          {registrationFields.map((field) => renderField({ ...field, type: 'datetime-local' }))}
          <p className="text-xs text-muted sm:col-span-2">Times entered in {timezone}. Leave either field blank to leave that side of the window open.</p>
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
