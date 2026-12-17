import { Suspense } from "react";
import SignIn from "./view";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <SignIn />
    </Suspense>
  );
}
