import useApiFields from '@hooks/useApiFields';

/**
 * Whether the Farm Calendar in use stores a fertiliser's nutrient concentration as text, so an N-P-K
 * ratio such as "15-2-15" fits. Its API has always called the field text while older versions store a
 * number, so the field can't tell; machine types arrived in the same Farm Calendar release, so they do.
 */
const useNpkConcentration = (): boolean => Boolean(useApiFields('AgriculturalMachines')?.machine_type);

export default useNpkConcentration;
