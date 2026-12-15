import BukuData from "@/components/BukuData";
import { REPORTORIUM } from "@/lib/buku-config";

export default function DaftarWasiat() {
  return <BukuData config={REPORTORIUM.wasiat} />;
}
