import CodeMirror from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";

type LatexEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export function LatexEditor({ value, onChange }: LatexEditorProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <CodeMirror
        value={value}
        height="220px"
        basicSetup={{
          lineNumbers: true,
          foldGutter: false
        }}
        extensions={[EditorView.lineWrapping]}
        onChange={onChange}
      />
    </div>
  );
}
