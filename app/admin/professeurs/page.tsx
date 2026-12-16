import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { ProfesseursTable } from "./professeurs-table";

export const metadata: Metadata = { title: "Professeurs" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Professeurs"
        description="Les professeurs de la plateforme, leurs matières et leurs zones."
        actions={
          <Button asChild>
            <Link href="/admin/professeurs/nouveau">
              <PlusIcon />
              Nouveau professeur
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<ListSkeleton count={5} className="h-12" />}>
        <ProfesseursTable />
      </Suspense>
    </>
  );
}
