import { describe, expect, it } from 'vitest';
import { orderedExporters } from '../registry';
import { minimalAnimations, minimalConfig, minimalLayers } from '../fixtures/minimal';

describe('vendor package fixtures', () => {
  it('builds minimal package for all vendors', () => {
    for (const exporter of orderedExporters) {
      const result = exporter.buildPackage(minimalLayers, minimalAnimations, minimalConfig);
      expect(result.validation.ok).toBe(true);
      expect(result.files.length).toBeGreaterThan(0);
      expect(result.imageBasePath.length).toBeGreaterThan(0);
      expect(result.suggestedFileName).toContain(exporter.id);
    }
  });

  it('contains all required root and module paths', () => {
    for (const exporter of orderedExporters) {
      const result = exporter.buildPackage(minimalLayers, minimalAnimations, minimalConfig);
      const filePaths = new Set(result.files.map((file) => file.path));
      const rules = exporter.getRules();
      const required = [...rules.requiredRootFiles, ...rules.commonModules].filter((r) => r.required);
      for (const pathRule of required) {
        if (pathRule.path.endsWith('/')) {
          expect(Array.from(filePaths).some((p) => p.startsWith(pathRule.path))).toBe(true);
        } else {
          // Honor preview jpg files are late-filled in export panel.
          if (pathRule.path.startsWith('preview/')) continue;
          expect(filePaths.has(pathRule.path)).toBe(true);
        }
      }
    }
  });
});
