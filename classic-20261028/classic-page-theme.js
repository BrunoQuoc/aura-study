// Shared headers for role-specific screens. The caller still owns routes and state.
const icons={
 book:"M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14",
 library:"M4 5h4v14H4zm6 0h4v14h-4zm6 1 3-1 3 13-3 1z",
 tasks:"M9 5H5v16h14V5h-4M9 3h6v4H9zm0 9h6m-6 4h6",
 edit:"M14 5H5v15h15v-9m-3-7 3 3m-9 9-4 1 1-4 10-10 3 3z",
 score:"M4 20h16M7 17v-6m5 6V7m5 10V4",
 calendar:"M4 6h16v14H4zm0 4h16M8 4v4m8-4v4M8 14h2m4 0h2m-8 3h2",
};
export function pageHeader(root,heading,{label,description,icon="book"}){
 root.classList.add("aura-screen");
 const hero=document.createElement("header");hero.className="aura-screen-head";
 const copy=document.createElement("div");copy.className="aura-screen-copy";
 const eyebrow=document.createElement("p");eyebrow.className="aura-screen-label";eyebrow.textContent=label;
 heading.tabIndex=-1;copy.append(eyebrow,heading);
 if(description){
  const p=document.createElement("p");p.className="aura-screen-description";p.textContent=description;copy.append(p);
 }
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
 const path=document.createElementNS(svg.namespaceURI,"path");path.setAttribute("d",icons[icon]??icons.book);svg.append(path);
 const mark=document.createElement("span");mark.className="aura-screen-mark";mark.append(svg);
 hero.append(copy,mark);root.append(hero);
}
