import { readFileSync } from "node:fs";
import path from "node:path";
import SiteBoot from "./SiteBoot";
import "./site.css";

const root = process.cwd();
const html = readFileSync(path.join(root, "src/app/site.html"), "utf8");
const script = readFileSync(path.join(root, "src/app/site.js"), "utf8");

export default function Home() {
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <SiteBoot code={script} />
    </>
  );
}
