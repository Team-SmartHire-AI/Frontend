export interface RichTextEditorProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  error?: string;
  className?: string;
}
