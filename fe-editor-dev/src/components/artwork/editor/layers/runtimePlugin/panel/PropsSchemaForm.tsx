'use client';

import type { JsonObject, JsonValue } from '@makeit-pod/core/artwork/plugin/runtime/json';
import type { PropsSchema } from '@makeit-pod/core/artwork/plugin/runtime/propsSchema';
import type React from 'react';
import { useEffect, useId, useState } from 'react';
import Select, { SelectItem } from '@/components/system/Select/Select';
import TextField from '@/components/system/TextField/TextField';
import Toggle from '@/components/system/Toggle/Toggle';
import {
  ArtworkAssetRoleField,
  ColorRoleField,
  FontRoleField,
  PatternRoleField,
} from './roleFields';

/**
 * A runtime plugin's panel, built from its `propsSchema` (core's JSON Schema subset): one
 * field per property, the widget chosen by type and by `x-makeit` (colour, font, pattern
 * library, artwork upload). Every string from the plugin (titles, descriptions, values) is
 * rendered as React text, never as HTML. Arrays are shown read-only in this version.
 *
 * `onChange` gets the whole props with one field changed and returns why it refused them
 * (a schema problem), or null; the field shows the refusal and keeps its old value.
 */
export interface PropsSchemaFormProps {
  schema: PropsSchema;
  value: JsonObject;
  onChange: (next: JsonObject) => string | null;
}

/** What a single field gets: its value and a commit returning the refusal, if any. */
interface FieldProps {
  name: string;
  schema: PropsSchema;
  value: JsonValue | undefined;
  onCommit: (value: JsonValue) => string | null;
}

const isObject = (value: JsonValue | undefined): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function FieldError({ message }: { message: string | null }): React.ReactElement | null {
  return message ? <p className='t10-regular text-(--content-danger-default)'>{message}</p> : null;
}

function Description({ text }: { text?: string }): React.ReactElement | null {
  return text ? <p className='t12-regular text-(--content-neutral-medium)'>{text}</p> : null;
}

/** A commit that keeps the last refusal to show it under the field. */
function useCommit(onCommit: FieldProps['onCommit']) {
  const [error, setError] = useState<string | null>(null);
  const commit = (value: JsonValue): boolean => {
    const refusal = onCommit(value);
    setError(refusal);
    return refusal === null;
  };
  return { error, setError, commit };
}

function StringField({ name, schema, value, onCommit }: FieldProps): React.ReactElement {
  const { error, commit } = useCommit(onCommit);
  const stored = typeof value === 'string' ? value : '';
  const [text, setText] = useState(stored);
  useEffect(() => setText(stored), [stored]);
  return (
    <TextField
      label={schema.title ?? name}
      description={schema.description}
      placeholder=''
      value={text}
      maxLength={schema.maxLength}
      isInvalid={error !== null}
      errorMessage={error ?? undefined}
      onChange={(next) => {
        setText(next);
        commit(next);
      }}
    />
  );
}

function boundsMessage(schema: PropsSchema): string | null {
  const { minimum, maximum } = schema;
  if (minimum !== undefined && maximum !== undefined) return `Between ${minimum} and ${maximum}`;
  if (minimum !== undefined) return `At least ${minimum}`;
  if (maximum !== undefined) return `At most ${maximum}`;
  return null;
}

/** The number in `text`, or why it is not one the schema allows. */
function parseNumber(text: string, schema: PropsSchema): number | string {
  const parsed = Number(text.trim());
  if (text.trim() === '' || !Number.isFinite(parsed)) return 'Enter a number';
  if (schema.type === 'integer' && !Number.isInteger(parsed)) return 'Enter a whole number';
  const outside =
    (schema.minimum !== undefined && parsed < schema.minimum) ||
    (schema.maximum !== undefined && parsed > schema.maximum);
  if (outside) return boundsMessage(schema) ?? 'Out of range';
  return parsed;
}

/** A number typed freely and committed on Enter or blur; Escape puts the stored one back. */
function NumberField({ name, schema, value, onCommit }: FieldProps): React.ReactElement {
  const { error, setError, commit } = useCommit(onCommit);
  const stored = typeof value === 'number' ? String(value) : '';
  const [text, setText] = useState(stored);
  useEffect(() => setText(stored), [stored]);

  const commitText = () => {
    if (text === stored) {
      setError(null);
      return;
    }
    const parsed = parseNumber(text, schema);
    if (typeof parsed === 'string') {
      setError(parsed);
      return;
    }
    commit(parsed);
  };

  return (
    <TextField
      label={schema.title ?? name}
      description={schema.description}
      placeholder=''
      inputMode={schema.type === 'integer' ? 'numeric' : 'decimal'}
      value={text}
      isInvalid={error !== null}
      errorMessage={error ?? undefined}
      onChange={setText}
      onBlur={commitText}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commitText();
        if (event.key === 'Escape') {
          setText(stored);
          setError(null);
        }
      }}
    />
  );
}

function EnumField({ name, schema, value, onCommit }: FieldProps): React.ReactElement {
  const { error, commit } = useCommit(onCommit);
  const options = schema.enum ?? [];
  const keyOf = (option: JsonValue) => JSON.stringify(option);
  return (
    <div className='flex flex-col gap-1'>
      <Select
        label={schema.title ?? name}
        description={schema.description}
        selectedKey={value === undefined ? null : keyOf(value)}
        onSelectionChange={(key) => {
          const option = options.find((candidate) => keyOf(candidate) === key);
          if (option !== undefined) commit(option);
        }}
      >
        {options.map((option) => {
          const label = typeof option === 'string' ? option : JSON.stringify(option);
          return (
            <SelectItem key={keyOf(option)} id={keyOf(option)} textValue={label}>
              {label}
            </SelectItem>
          );
        })}
      </Select>
      <FieldError message={error} />
    </div>
  );
}

function BooleanField({ name, schema, value, onCommit }: FieldProps): React.ReactElement {
  const { error, commit } = useCommit(onCommit);
  return (
    <div className='flex flex-col gap-1'>
      <div className='flex items-center justify-between gap-2'>
        <span className='t12-medium text-(--content-neutral-strong)'>{schema.title ?? name}</span>
        <Toggle
          aria-label={schema.title ?? name}
          isSelected={value === true}
          onChange={(selected) => commit(selected)}
        />
      </div>
      <Description text={schema.description} />
      <FieldError message={error} />
    </div>
  );
}

function ArrayField({ name, schema, value }: FieldProps): React.ReactElement {
  const count = Array.isArray(value) ? value.length : 0;
  return (
    <div className='flex flex-col gap-1'>
      <span className='t12-medium text-(--content-neutral-medium)'>{schema.title ?? name}</span>
      <span className='t14-regular text-(--content-neutral-strong)'>
        {count === 1 ? '1 item' : `${count} items`}
      </span>
      <Description text={schema.description} />
    </div>
  );
}

function ObjectField({ name, schema, value, onCommit }: FieldProps): React.ReactElement {
  const titleId = useId();
  const current = isObject(value) ? value : {};
  return (
    <fieldset aria-labelledby={titleId} className='flex flex-col gap-3'>
      <span id={titleId} className='t12-semibold text-(--content-neutral-strong)'>
        {schema.title ?? name}
      </span>
      <Description text={schema.description} />
      <ObjectFields schema={schema} value={current} onChange={(next) => onCommit(next)} />
    </fieldset>
  );
}

function RoleField(props: FieldProps): React.ReactElement {
  const { name, schema, value, onCommit } = props;
  const { error, commit } = useCommit(onCommit);
  const label = schema.title ?? name;
  let field: React.ReactElement;
  switch (schema['x-makeit']) {
    case 'color':
      field = (
        <ColorRoleField
          label={label}
          value={typeof value === 'string' ? value : ''}
          onChange={commit}
        />
      );
      break;
    case 'fontFamily':
      field = (
        <FontRoleField
          label={label}
          value={typeof value === 'string' ? value : ''}
          onChange={commit}
        />
      );
      break;
    case 'patternImage':
      field = (
        <PatternRoleField
          label={label}
          value={typeof value === 'string' ? value : ''}
          onChange={commit}
        />
      );
      break;
    default:
      field = (
        <ArtworkAssetRoleField
          label={label}
          value={typeof value === 'number' ? value : 0}
          onChange={commit}
        />
      );
  }
  return (
    <div className='flex flex-col gap-1'>
      {field}
      <Description text={schema.description} />
      <FieldError message={error} />
    </div>
  );
}

function SchemaField(props: FieldProps): React.ReactElement {
  const { schema } = props;
  if (schema['x-makeit']) return <RoleField {...props} />;
  if (schema.enum) return <EnumField {...props} />;
  switch (schema.type) {
    case 'string':
      return <StringField {...props} />;
    case 'number':
    case 'integer':
      return <NumberField {...props} />;
    case 'boolean':
      return <BooleanField {...props} />;
    case 'object':
      return <ObjectField {...props} />;
    default:
      return <ArrayField {...props} />;
  }
}

function ObjectFields({ schema, value, onChange }: PropsSchemaFormProps): React.ReactElement {
  return (
    <>
      {Object.entries(schema.properties ?? {}).map(([name, field]) => (
        <SchemaField
          key={name}
          name={name}
          schema={field}
          value={value[name]}
          onCommit={(next) => onChange({ ...value, [name]: next })}
        />
      ))}
    </>
  );
}

export default function PropsSchemaForm(props: PropsSchemaFormProps): React.ReactElement {
  return (
    <div className='flex flex-col gap-3'>
      <ObjectFields {...props} />
    </div>
  );
}
