import { SDG_NUMBERS, SDGS } from '@/lib/sdgs';

import { Select } from './kit';

export function SdgSelect({
  none,
  ...props
}: React.ComponentProps<typeof Select> & { none?: string }) {
  return (
    <Select {...props}>
      {none ? <option value="">{none}</option> : null}
      {SDG_NUMBERS.map((n) => (
        <option key={n} value={n}>
          {n}. {SDGS[n]}
        </option>
      ))}
    </Select>
  );
}
