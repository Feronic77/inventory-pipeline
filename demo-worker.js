const runtimeUrl = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
importScripts("demo-config.js", runtimeUrl + "pyodide.js");

let runtime;
function prepare() {
  if (!runtime) {
    runtime = (async () => {
      const python = await loadPyodide({indexURL: runtimeUrl});
      const config = self.demoConfig;
      if (config.packages.length) await python.loadPackage(config.packages);
      python.FS.mkdir("/demo");
      python.FS.chdir("/demo");
      await Promise.all(config.files.map(async path => {
        const response = await fetch(path);
        if (!response.ok) throw new Error("Could not load " + path);
        const folder = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
        if (folder) python.FS.mkdirTree("/demo/" + folder);
        python.FS.writeFile("/demo/" + path, new Uint8Array(await response.arrayBuffer()));
      }));
      python.runPython("import sys\nsys.path.insert(0, '/demo')\nfrom browser_demo import run_demo, json");
      return python;
    })();
  }
  return runtime;
}

self.addEventListener("message", async event => {
  const {id, input} = event.data;
  try {
    const python = await prepare();
    python.globals.set("demo_input", JSON.stringify(input));
    try {
      const output = python.runPython(
        "json.dumps(run_demo(" + JSON.stringify(self.demoConfig.tool) + ", json.loads(demo_input)))",
      );
      self.postMessage({id, result: JSON.parse(output)});
    } finally {
      python.globals.delete("demo_input");
    }
  } catch (error) {
    const message = String(error?.message ?? error).split("\n").filter(Boolean).at(-1);
    self.postMessage({id, error: message?.replace(/^ValueError: /, "") || "The demo could not run."});
  }
});
