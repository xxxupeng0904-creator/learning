import { useEffect, useRef, useCallback, useState } from 'react';
import Editor from '@monaco-editor/react';
import { useEditorStore } from '../../stores/editorStore';
import { getExporter } from '../../exporters/registry';
import { Copy, Check, RefreshCw, AlertTriangle } from 'lucide-react';

function getXmlSyntaxError(xml: string): string | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'application/xml');
    const errorNode = doc.querySelector('parsererror');
    if (!errorNode) return null;
    return errorNode.textContent?.trim() || 'XML 语法错误';
  } catch {
    return 'XML 语法错误';
  }
}

export function XmlEditor() {
  const layers = useEditorStore((s) => s.layers);
  const animations = useEditorStore((s) => s.animations);
  const config = useEditorStore((s) => s.config);
  const exportVendor = useEditorStore((s) => s.exportVendor);
  const generatedXml = useEditorStore((s) => s.generatedXml);
  const setGeneratedXml = useEditorStore((s) => s.setGeneratedXml);
  const [copied, setCopied] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [validationIssues, setValidationIssues] = useState<
    Array<{ severity: 'error' | 'warning'; code: string; message: string }>
  >([]);
  const [xmlSyntaxError, setXmlSyntaxError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipManualFlagRef = useRef(false);

  const exporter = getExporter(exportVendor);

  // Auto-generate XML when layers/animations change
  useEffect(() => {
    if (manualMode) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const result = exporter.generateXmlWithValidation(layers, animations, config);
      skipManualFlagRef.current = true;
      setGeneratedXml(result.xml);
      setValidationIssues(result.validation.issues);
      setXmlSyntaxError(null);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [layers, animations, config, setGeneratedXml, manualMode, exporter]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(generatedXml);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = generatedXml;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [generatedXml]);

  const handleRefresh = useCallback(() => {
    const result = exporter.generateXmlWithValidation(layers, animations, config);
    setManualMode(false);
    skipManualFlagRef.current = true;
    setGeneratedXml(result.xml);
    setValidationIssues(result.validation.issues);
    setXmlSyntaxError(null);
  }, [layers, animations, config, setGeneratedXml, exporter]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2.5 border-b border-[var(--border)] flex items-center justify-between bg-black/10">
        <div className="flex items-center gap-2">
          <h3 className="panel-title">
            导出代码
          </h3>
          {manualMode && (
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px]">
              手动编辑中
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleRefresh}
            className="p-2 rounded-md hover:bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="用当前可视化状态重建 XML"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleCopy}
            className="p-2 rounded-md hover:bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="复制"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
      {(validationIssues.length > 0 || xmlSyntaxError) && (
        <div className="px-3 py-2 border-b border-[var(--border)] bg-black/20">
          <div className="flex items-center gap-1 text-xs text-amber-300 mb-1">
            <AlertTriangle className="w-3 h-3" />
            语法检查: {validationIssues.filter((v) => v.severity === 'error').length} 错误，
            {validationIssues.filter((v) => v.severity === 'warning').length} 警告
          </div>
          {xmlSyntaxError && (
            <div className="text-xs text-red-300 mb-1">[XML_PARSE_ERROR] {xmlSyntaxError}</div>
          )}
          <div className="max-h-20 overflow-y-auto space-y-0.5">
            {validationIssues.slice(0, 6).map((issue, idx) => (
              <div
                key={`${issue.code}-${idx}`}
                className={`text-xs ${
                  issue.severity === 'error' ? 'text-red-300' : 'text-amber-200'
                }`}
              >
                [{issue.code}] {issue.message}
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex-1">
        <Editor
          height="100%"
          language="xml"
          theme="vs-dark"
          value={generatedXml}
          onChange={(value) => {
            if (value !== undefined) {
              if (skipManualFlagRef.current) {
                skipManualFlagRef.current = false;
              } else {
                setManualMode(true);
              }
              setXmlSyntaxError(getXmlSyntaxError(value));
              setGeneratedXml(value);
            }
          }}
          options={{
            readOnly: false,
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: 'on',
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            renderLineHighlight: 'line',
            padding: { top: 8 },
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
