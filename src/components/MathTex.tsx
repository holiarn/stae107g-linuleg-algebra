import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export interface MathTexProps {
  tex: string;
  block?: boolean;
  display?: boolean;
  className?: string;
}

export const MathTex: React.FC<MathTexProps> = ({
  tex,
  block = false,
  display = false,
  className = '',
}) => {
  const isBlock = block || display;

  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: isBlock,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex, isBlock]);

  if (isBlock) {
    return (
      <div
        className={`my-2 overflow-x-auto ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

function renderWithMathPlaceholders(
  segment: string,
  mathChunks: string[],
  keyPrefix: string
): React.ReactNode[] {
  const parts = segment.split(/(@@MATH_\d+@@)/g);
  return parts.map((part, idx) => {
    const m = /^@@MATH_(\d+)@@$/.exec(part);
    if (m) {
      const mathIdx = Number(m[1]);
      return <MathTex key={`${keyPrefix}-m-${idx}`} tex={mathChunks[mathIdx]} />;
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

/**
 * Renders Icelandic text containing inline $...$ LaTeX segments, **bold**, and *italic* cleanly.
 */
export const MathText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const nodes = useMemo(() => {
    const mathChunks: string[] = [];
    const masked = text.replace(/\$([^$]+)\$/g, (_, tex: string) => {
      const idx = mathChunks.length;
      mathChunks.push(tex);
      return `@@MATH_${idx}@@`;
    });

    const boldSplit = masked.split(/(\*\*[^*]+\*\*)/g);
    return boldSplit.map((bPart, bIdx) => {
      if (bPart.startsWith('**') && bPart.endsWith('**') && bPart.length > 4) {
        const inner = bPart.slice(2, -2);
        return (
          <strong key={`b-${bIdx}`} className="font-bold text-slate-900 dark:text-white">
            {renderWithMathPlaceholders(inner, mathChunks, `b-${bIdx}`)}
          </strong>
        );
      }

      const italicSplit = bPart.split(/(\*[^*]+\*)/g);
      return (
        <React.Fragment key={`p-${bIdx}`}>
          {italicSplit.map((iPart, iIdx) => {
            if (iPart.startsWith('*') && iPart.endsWith('*') && iPart.length > 2) {
              const inner = iPart.slice(1, -1);
              return (
                <em key={`i-${bIdx}-${iIdx}`} className="italic">
                  {renderWithMathPlaceholders(inner, mathChunks, `i-${bIdx}-${iIdx}`)}
                </em>
              );
            }
            return renderWithMathPlaceholders(iPart, mathChunks, `n-${bIdx}-${iIdx}`);
          })}
        </React.Fragment>
      );
    });
  }, [text]);

  return <span className={className}>{nodes}</span>;
};

export default MathTex;
