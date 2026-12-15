import { Skeleton } from "@/components/ui/card";

export default function EventLoading() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-80 w-full" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    </div>
  );
}
