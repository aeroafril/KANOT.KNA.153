import BukuData from "@/components/BukuData";
import { REPORTORIUM } from "@/lib/buku-config";

export default function DaftarAkta() {
  return <BukuData config={REPORTORIUM.akta} />;
}
