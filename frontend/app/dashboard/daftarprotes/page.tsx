import BukuData from "@/components/BukuData";
import { REPORTORIUM } from "@/lib/buku-config";

export default function DaftarProtes() {
  return <BukuData config={REPORTORIUM.protes} />;
}
