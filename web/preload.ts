import type { Plugin } from "vite";

// Start only the selected route's static dependencies while the entry module
// is in flight. Never preload another route's components or authenticated data.
export function preloadRoutes(): Plugin {
  return {
    name: "lilyco-preload-routes",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const html = bundle["index.html"];
      if (html?.type !== "asset" || typeof html.source !== "string") return;
      const routes: Record<string, string[]> = {};
      for (const name of ["Portal", "main", "Tutorial", "Downloads"]) {
        const page = Object.values(bundle).find(
          (chunk) => chunk.type === "chunk" && chunk.name === name,
        );
        if (!page) throw Error("Missing route chunk " + name);
        const files = new Set<string>();
        function add(file: string) {
          const chunk = bundle[file];
          if (files.has(file) || chunk?.type !== "chunk") return;
          files.add(file);
          for (const css of chunk.viteMetadata?.importedCss ?? [])
            files.add(css);
          chunk.imports.forEach(add);
        }
        add(page.fileName);
        routes[name] = Array.from(files, (file) => "./" + file);
      }
      const hints = `<script>
(()=>{
const {pathname,search,hash}=location;
const route=(pathname==="/setup"||pathname==="/setup/")?"Tutorial":(pathname==="/downloads"||pathname==="/downloads/")?"Downloads":pathname!=="/"||hash?"main":!search?"Portal":/^\\?setup=verge(?:&case=paused)?$/.test(search)?"Tutorial":"main";
const files=${JSON.stringify(routes)};
for(const href of files[route]){
 const link=document.createElement("link");
 if(href.endsWith(".css")){link.rel="preload";link.as="style"}else link.rel="modulepreload";
 link.crossOrigin="anonymous";link.href=href;document.head.appendChild(link);
}
})();
</script>`;
      html.source = html.source.replace(
        '<script type="module"',
        hints + '\n<script type="module"',
      );
    },
  };
}
