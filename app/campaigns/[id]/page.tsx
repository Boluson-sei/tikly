import { Suspense } from "react";
import View from "./view";

export default function Page() {
  return (
    <Suspense fallback={<div className="max-w-[1360px] mx-auto px-6 py-10 text-on-surface-variant">Loading…</div>}>
      <View />
    </Suspense>
  );
}
