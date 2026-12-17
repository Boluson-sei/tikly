import { Suspense } from "react";
import View from "./view";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <View />
    </Suspense>
  );
}
