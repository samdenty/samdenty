import type { Metadata } from 'next';

// The UI lives in the root layout (<App />) so the 3D scene never remounts;
// this route only exists so /work loads straight into the Work view.
export const metadata: Metadata = { title: 'Work — Sam Denty' };

export default function WorkPage() {
  return null;
}
