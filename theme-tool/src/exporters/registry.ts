import type { VendorId } from './rules';
import type { PlatformExporter } from './types';
import { huaweiExporter } from './vendors/huawei';
import { honorExporter } from './vendors/honor';
import { oppoExporter } from './vendors/oppo';
import { vivoExporter } from './vendors/vivo';
import { xiaomiExporter } from './vendors/xiaomi';

export const exporterRegistry: Record<VendorId, PlatformExporter> = {
  xiaomi: xiaomiExporter,
  huawei: huaweiExporter,
  honor: honorExporter,
  oppo: oppoExporter,
  vivo: vivoExporter,
};

export const orderedExporters: PlatformExporter[] = [
  xiaomiExporter,
  huaweiExporter,
  honorExporter,
  oppoExporter,
  vivoExporter,
];

export function getExporter(vendor: VendorId): PlatformExporter {
  return exporterRegistry[vendor];
}
