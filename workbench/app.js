function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function table(headings, rows) {
  const wrapper = document.createElement("div");
  wrapper.className = "table-wrap";
  const table = document.createElement("table");
  const head = table.createTHead().insertRow();
  for (const heading of headings) {
    const cell = element("th", heading);
    cell.scope = "col";
    head.append(cell);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) tr.insertCell().textContent = value;
  }
  wrapper.append(table);
  return wrapper;
}
const render = {
  stock(result, data) {
    result.append(element("h3", "Imported stock"), table(
      ["Item", "Location", "Quantity"],
      data.stock.map(row => [row.item, row.location, row.quantity]),
    ), element("h3", "Rejected rows: " + data.rejected.length));
    if (data.rejected.length) {
      result.append(table(["Batch", "Line", "Reason"],
        data.rejected.map(row => [row.file, row.line, row.reason])));
    }
  },
};
for (const form of document.querySelectorAll("form[data-tool]")) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const tool = form.dataset.tool;
    const result = form.closest("section").querySelector(".result");
    const button = form.querySelector("button");
    button.disabled = true;
    result.textContent = "Running…";
    try {
      const response = await fetch("/api/" + tool, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      result.replaceChildren();
      render[tool](result, data);
    } catch (error) {
      result.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}
