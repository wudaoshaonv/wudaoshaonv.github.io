const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const reader = one("#detail");
const slide = one(".modal-inner");
const caseBody = one("#case-body");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const menu = one(".menu");
const nav = one("#nav");
const allCases = [...projects, ...explorations];
const portraits = [
  ["me1","雷瑷嘉在镜头前比耶"],
  ["me16","雷瑷嘉戴着赛车头盔"],
  ["me18","雷瑷嘉拿着黄色相机眨眼"]
];
const arrow = '<span class="ne" aria-hidden="true"></span>';
let portraitIndex = 0;
let activeProject = "";
let fromPortfolio = false;
let lastTrigger;
let toastTimer;
let galleryObserver;

const space = document.documentElement;
const wardrobe = one(".wardrobe");
const motion = one(".motion-option input");
const intro = one(".intro");
const collage = one(".scrap");

function setPreference(key, value) {
  space.dataset[key] = value;
  try {
    localStorage.setItem("aijia-" + key, value);
  } catch {
    // A private browser may only allow a choice for the current page.
  }
}

for (const theme of all(".themes input")) {
  theme.checked = theme.value === (space.dataset.skin || "sky");
  theme.addEventListener("change", () => setPreference("skin", theme.value));
}

let collageFrame;
function resetCollage() {
  cancelAnimationFrame(collageFrame);
  collageFrame = 0;
  collage.style.removeProperty("--dx");
  collage.style.removeProperty("--dy");
}

function syncMotion() {
  motion.checked = space.dataset.motion === "on" || (space.dataset.motion !== "off" && !reduced.matches);
  if (motion.checked) return;
  resetCollage();
  all(".confetti").forEach(star => star.remove());
  one(".me").getAnimations().forEach(animation => animation.cancel());
}
syncMotion();
reduced.addEventListener("change", syncMotion);
motion.addEventListener("change", () => {
  setPreference("motion", motion.checked ? "on" : "off");
  syncMotion();
});

intro.addEventListener("pointermove", event => {
  if (!motion.checked || event.pointerType !== "mouse" || collageFrame) return;
  collageFrame = requestAnimationFrame(() => {
    collageFrame = 0;
    const box = intro.getBoundingClientRect();
    collage.style.setProperty("--dx", ((event.clientX - box.left) / box.width - .5) * 28 + "px");
    collage.style.setProperty("--dy", ((event.clientY - box.top) / box.height - .5) * 24 + "px");
  });
});
intro.addEventListener("pointerleave", resetCollage);

function scatterStars(event) {
  const box = collage.getBoundingClientRect();
  const x = event.detail ? event.clientX - box.left : box.width * .5;
  const y = event.detail ? event.clientY - box.top : box.height * .5;
  const colors = ["#fff", "var(--pink)", "var(--sun)", "var(--blue)"];
  for (let i = 0; i < 12; i++) {
    const star = document.createElement("i");
    star.className = "confetti";
    star.setAttribute("aria-hidden", "true");
    star.style.background = colors[i % colors.length];
    star.style.width = (12 + Math.random() * 16) + "px";
    star.style.left = x + "px";
    star.style.top = y + "px";
    collage.append(star);
    const angle = i * Math.PI / 6;
    const radius = box.width * (.14 + Math.random() * .2);
    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius;
    const flight = star.animate([
      {transform:"translate(-50%,-50%) scale(.4)"},
      {transform:`translate(${dx * .65}px,${dy * .65}px) rotate(55deg)`,opacity:1,offset:.38},
      {transform:`translate(${dx}px,${dy + 24}px) rotate(110deg) scale(.2)`,opacity:0}
    ], {duration:720,easing:"ease-out"});
    flight.onfinish = () => star.remove();
  }
}

for (const image of all(".me, .snapshot img")) {
  const reveal = () => image.classList.remove("preview");
  if (image.complete && image.naturalWidth) reveal();
  else image.addEventListener("load", reveal, {once:true});
}

one(".portrait").addEventListener("click", event => {
  portraitIndex = (portraitIndex+1)%portraits.length;
  const [file,label] = portraits[portraitIndex];
  const image = one(".me");
  image.src = "assets/"+file+".webp";
  image.alt = label;
  if (!motion.checked) return;
  scatterStars(event);
  image.animate([
    {transform:"rotate(6deg) scale(.88)",opacity:.45},
    {transform:"rotate(-3deg) scale(1.025)"},
    {transform:"none",opacity:1}
  ],{duration:340,easing:"ease-out"});
});
const track = one(".ribbon-track");
track.append(track.firstElementChild.cloneNode(true));
if ("IntersectionObserver" in window) {
  const animations = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle("offscreen", !entry.isIntersecting);
  });
  animations.observe(intro);
  animations.observe(one(".ribbon"));
}

function setMenu(isOpen) {
  menu.setAttribute("aria-expanded",isOpen);
  menu.setAttribute("aria-label",isOpen?"收起菜单":"展开菜单");
  nav.classList.toggle("shown",isOpen);
}
menu.addEventListener("click",()=>setMenu(menu.getAttribute("aria-expanded")==="false"));
document.addEventListener("click",e=>{
  if(!e.target.closest(".menu")) setMenu(false);
  if (!wardrobe.contains(e.target)) wardrobe.open = false;
});
wardrobe.addEventListener("focusout", event => {
  if (event.relatedTarget && !wardrobe.contains(event.relatedTarget)) wardrobe.open = false;
});
document.addEventListener("keydown",e=>{
  if (e.key === "Escape" && wardrobe.open) {
    wardrobe.open = false;
    wardrobe.querySelector("summary").focus();
  }
  if (e.key==="Escape" && menu.getAttribute("aria-expanded")==="true") {
    setMenu(false);
    menu.focus();
  }
});

const navLinks = all("#nav a");
const sections = navLinks.map(link=>one(link.hash));
let currentSection;
function markSection() {
  const section = sections.filter(el=>el.getBoundingClientRect().top<=135).at(-1);
  if (section === currentSection) return;
  currentSection = section;
  navLinks.forEach(link=>link.classList.toggle("active",section?.id===link.hash.slice(1)));
}
window.addEventListener("scroll",markSection,{passive:true});

function picture(name,cls="",alt="",priority="auto") {
  const load = priority === "high" ? 'fetchpriority="high"' : 'loading="lazy" fetchpriority="'+priority+'"';
  return '<img '+load+' decoding="async" src="assets/'+name+'.webp" class="'+cls+'" alt="'+alt+'">';
}

function coverFor(item) {
  if (!item.color) {
    return picture(item.cover || "explore-"+item.id,"explore-art");
  }
  if (item.id === "stock") {
    return '<span class="stock">'+picture("market","market")+'<span class="petframe">'+picture("pet","pet")+'</span></span>';
  }
  if (item.id === "voice") {
    const lengths = [11, 18, 13, 29, 50, 73, 56, 95, 62, 43, 72, 41, 31, 21, 13, 28, 52, 39, 83, 98, 68, 50, 72, 36, 26, 51, 33, 13, 20, 9];
    const bars = lengths.map(height => `<i style="height:${height}%"></i>`).join("");
    return `<span class="voice-art">
      <span class="greeting">Hello? <img src="assets/smile.png" alt=""></span>
      <span class="wave">${bars}</span>
      <img class="voice-accent" src="assets/glint.png" alt="">
    </span>`;
  }
  if (item.id === "yoyo") {
    return `<span class="yoyo-art">
      <span class="orb"></span>
      <span class="plan-card"><b>YOYO</b><i></i><i></i><i></i></span>
      <img class="yoyo-accent" src="assets/spark.png" alt="">
    </span>`;
  }
  return '<span class="deck">'+["card29","card51","card21"].map(file=>picture(file)).join("")+'</span>';
}

function projectCard(item) {
  const tone = item.color ? ` style="--tone:${item.color}"` : "";
  const card = `<button class="project" data-case="${item.id}">
    <span class="cover"${tone}>
      <span aria-hidden="true">${coverFor(item)}</span>
      <span class="project-kicker"><span>${item.label}</span></span>
    </span>
    <span class="project-title">${item.title}${arrow}</span>
    <span class="project-desc">${item.desc}</span>
  </button>`;
  if (!item.link) return card;
  return `<div class="linked-project">${card}
    <a href="${item.link[1]}" target="_blank" rel="noopener noreferrer">${item.link[0]}${arrow}</a>
  </div>`;
}
one("#work .project-list").innerHTML = projects.map(projectCard).join("");
one(".explore-list").innerHTML = explorations.map(projectCard).join("");

function productTour(modules) {
  const count = modules.reduce((total,[name,features]) => total + features.length, 0);
  const rows = modules.map(([name,features]) => {
    const tiles = features.map(([file,title,caption,focus]) => {
      const crop = focus == null ? "" : ` class="crop" style="--focus:${focus}%"`;
      return `<button class="tour-screen" aria-label="放大查看${title}" aria-haspopup="dialog">
        <span class="tour-shot"><img loading="lazy" decoding="async" src="assets/${file}.webp" alt="${caption}"${crop}></span>
        <b>${title}</b>
      </button>`;
    }).join("");
    return `<div><dt>${name}</dt><dd>${tiles}</dd></div>`;
  }).join("");
  return `<details class="stock-tour">
    <summary>产品功能 · ${modules.length} 个模块，${count} 项功能</summary>
    <dl>${rows}</dl>
  </details>`;
}

const viewer = one("#image-view");
const zoom = one(".view-zoom");
const frame = one(".view-frame");
const back = one(".view-back");
const forward = one(".view-forward");

function resetZoom() {
  zoom.setAttribute("aria-pressed","false");
  zoom.setAttribute("aria-label","放大图片");
  zoom.style.removeProperty("--zoom-width");
  frame.scrollTo(0,0);
}

function relatedLink(title, demo) {
  if (!demo) return "";
  const [label, href] = demo;
  return `<a class="related-link" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${title} · ${label}（新窗口）">${label}${arrow}</a>`;
}

function previewScreens(screens, start, context, related) {
  let index = start;
  const render = () => {
    const [file,title,caption,action] = screens[index];
    const last = index === screens.length-1;
    resetZoom();
    zoom.innerHTML = picture(file,"",title,"high");
    one("#image-context").textContent = context;
    one("#image-title").textContent = title;
    one(".view-info .related-link")?.remove();
    one("#image-title").insertAdjacentHTML("afterend",relatedLink(title,related?.[file]));
    one("#image-caption").textContent = caption;
    one(".view-count").textContent = (index+1)+" / "+screens.length;
    back.disabled = index === 0;
    forward.disabled = last && !action;
    forward.textContent = action ? action+" →" : "→";
    forward.setAttribute("aria-label",action || "下一张");
    forward.classList.toggle("walk-action",Boolean(action));
    viewer.scrollTop = 0;
  };
  back.onclick = () => {
    index--;
    render();
  };
  forward.onclick = () => {
    index = (index+1) % screens.length;
    render();
  };
  render();
  viewer.showModal();
}

zoom.addEventListener("click",e => {
  if (zoom.getAttribute("aria-pressed") === "true") return resetZoom();
  const image = zoom.querySelector("img");
  if (!image.naturalWidth) return;
  const rect = image.getBoundingClientRect();
  // Account for the margins around a landscape screenshot in a portrait viewport.
  const ratio = image.naturalWidth/image.naturalHeight;
  const width = Math.min(rect.width, rect.height*ratio);
  const x = e.detail ? (e.clientX-rect.left-rect.width/2)/width : 0;
  const y = e.detail ? (e.clientY-rect.top-rect.height/2)/(width/ratio) : 0;
  zoom.style.setProperty("--zoom-width",width*2+"px");
  zoom.setAttribute("aria-pressed","true");
  zoom.setAttribute("aria-label","还原图片");
  frame.scrollLeft = (x+.5)*image.clientWidth-frame.clientWidth/2;
  frame.scrollTop = (y+.5)*image.clientHeight-frame.clientHeight/2;
});
one(".view-exit").addEventListener("click",() => viewer.close());
viewer.addEventListener("click",e => {
  if (e.target === viewer || e.target === frame) viewer.close();
});
viewer.addEventListener("keydown",e => {
  if (zoom.getAttribute("aria-pressed") === "true") return;
  if (e.key === "ArrowLeft") back.click();
  if (e.key === "ArrowRight") forward.click();
});
viewer.addEventListener("close",() => {
  if (!viewer.open) zoom.replaceChildren();
});

function setupPreviews(item) {
  if (item.modules) {
    const tour = one(".stock-tour");
    tour.addEventListener("toggle",() => {
      if (tour.open) tour.scrollIntoView({block:"start",behavior:"instant"});
    });
    const screens = item.modules.flatMap(([name,features]) =>
      features.map(([file,title,caption]) => [file,name+" · "+title,caption])
    );
    all(".tour-screen").forEach((tile,i) => {
      tile.addEventListener("click",() => previewScreens(screens,i,item.title));
    });
  }
  if (!item.preview) return;
  all(".case-gallery figure > a").forEach((link,i) => {
    link.addEventListener("click",e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      previewScreens(item.gallery,i,item.title,item.related);
    });
  });
  if (item.walkthrough) {
    one(".walk-start").addEventListener("click",() => previewScreens(item.walkthrough,0,item.preview));
  }
}

function mediaFor(item){
  if (item.outcome) {
    return `<div class="outcome"><span>${item.outcome[1]}</span><strong>${item.outcome[0]}</strong></div>`;
  }
  if(item.film){
    return `<figure class="case-media">
      <video controls playsinline preload="none" aria-label="${item.caption}" poster="assets/${item.poster}.webp" src="films/${item.film}.mp4"></video>
      <figcaption class="case-caption">${item.caption}</figcaption>
    </figure>`;
  }
  return "";
}

function caseNotes(item) {
  if (item.quality) {
    const metrics=item.quality.map(([value,label]) =>
      `<div><dt>${label}</dt><dd>${value}</dd></div>`
    ).join("");
    return `<p class="contribution">${item.training}</p><dl class="metrics">${metrics}</dl>`;
  }
  if (item.sections) {
    const notes=item.sections.map(([title,body],index) => {
      const art = item.sectionArt ? picture(item.sectionArt[index],"paper-figure") : "";
      return `<section>${art}<h3>${title}</h3><p class="contribution">${body}</p></section>`;
    }).join("");
    return `<div class="case-notes">${notes}</div>`;
  }
  return "";
}

function galleryFor(item) {
  if (!item.gallery) return "";
  const walkthrough = item.walkthrough
    ? '<button class="walk-start" aria-haspopup="dialog">预览流程 →</button>' : "";
  const prototype = item.prototype
    ? `<a class="prototype-link" href="${item.prototype[1]}" target="_blank" rel="noopener noreferrer" aria-label="${item.title} · ${item.prototype[0]}（新窗口）">${item.prototype[0]}${arrow}</a>` : "";
  const preview = item.preview
    ? `<div class="preview-head">
        <strong>${item.preview}</strong>
        <div class="preview-actions">${walkthrough}${prototype}</div>
      </div>` : "";
  const source = item.source
    ? `<div class="gallery-source">
        <span>${item.source[0]} · <a href="${item.source[2]}" target="_blank" rel="noopener">${item.source[1]}${arrow}</a></span>
        ${item.demo ? '<button class="demo-toggle" aria-controls="demo-film" aria-expanded="false">播放演示 · 9 秒</button>' : ""}
      </div>`
    : "";
  const demo = item.demo
    ? `<video hidden id="demo-film" controls playsinline preload="none" aria-label="${item.source[0]}" poster="assets/${item.gallery[0][0]}.webp" src="films/${item.demo}.mp4"></video>`
    : "";
  const visible = item.phones && window.matchMedia("(min-width:721px)").matches ? 3 : 1;
  const slides = item.gallery.map(([file,title,description],index) => {
    const previewFile = item.id === "stock" ? "preview/"+file : file;
    const image = picture(previewFile,"",title,index < visible ? "high" : "low");
    const launch = relatedLink(title,item.related?.[file]);
    const heading = launch ? `<span class="screen-actions"><b>${title}</b>${launch}</span>` : `<b>${title}</b>`;
    return `<figure>
      <a href="assets/${file}.webp" target="_blank" rel="noopener" aria-label="放大查看${title}">${image}</a>
      <figcaption class="screen-note">${heading}${description}</figcaption>
    </figure>`;
  }).join("");
  return `<div class="case-media ${item.source?"public-gallery":""}">
    ${preview}
    ${source}
    ${demo}
    <div class="gallery-panel">
      <div class="case-gallery ${item.phones?"phones":""}">${slides}</div>
      <div class="gallery-nav">
        <button aria-label="上一张" data-step="-1">←</button>
        <span aria-live="polite"></span>
        <button aria-label="下一张" data-step="1">→</button>
      </div>
    </div>
  </div>`;
}

function setupGallery(){
  const strip=one(".case-gallery");
  const pager=one(".gallery-nav");
  if (!pager) return;
  const cells=Array.from(strip.children);
  const step=()=>cells[1].getBoundingClientRect().left-cells[0].getBoundingClientRect().left;
  let index=0;
  let visible=1;
  function update(){
    if (!strip.clientWidth) return;
    const limit=strip.scrollWidth-strip.clientWidth;
    const cellWidth=cells[0].getBoundingClientRect().width;
    visible=Math.max(1,Math.floor((strip.clientWidth + 1 - cellWidth) / step()) + 1);
    const last=cells.length-visible;
    const atEnd=strip.scrollLeft>=limit-1;
    index=atEnd ? last : Math.max(0,Math.round(strip.scrollLeft/step()));
    pager.hidden=limit<=1;
    const numbers=visible>1 ? (index+1)+"–"+(index+visible) : index+1;
    pager.querySelector("span").textContent=numbers+" / "+cells.length;
    pager.firstElementChild.disabled=strip.scrollLeft<=1;
    pager.lastElementChild.disabled=atEnd;
  }
  strip.addEventListener("scroll",update,{passive:true});
  all("[data-step]").forEach(b=>b.addEventListener("click",()=>{
    const jump=cells.length%visible===0 ? visible : 1;
    const target=index+Number(b.dataset.step)*jump;
    strip.scrollTo({left:target*step(),behavior:motion.checked?"smooth":"instant"});
  }));
  update();
  galleryObserver=new ResizeObserver(update);
  galleryObserver.observe(strip);
  const toggle=one(".demo-toggle");
  if(toggle) {
    const video=one("#demo-film");
    const panel=one(".gallery-panel");
    toggle.addEventListener("click",()=>{
      const showVideo=video.hidden;
      panel.hidden=showVideo;
      video.hidden=!showVideo;
      toggle.setAttribute("aria-expanded",showVideo);
      toggle.textContent=showVideo ? "返回界面图" : "播放演示 · 9 秒";
      if(showVideo) {
        playVideo(video);
        video.closest(".public-gallery").scrollIntoView({block:"nearest",behavior:"instant"});
      } else {
        video.pause();
      }
    });
  }
}
function playVideo(video) {
  video.play().catch(error=>{
    if (error.name!=="AbortError" && video.isConnected) video.focus({preventScroll:true});
  });
}

function setupBuyerPractice() {
  one(".next").before(one("#buyer-practice").content.cloneNode(true));
  const stages=all(".stage");
  const steps=all(".steps li");
  const minimum=one("#minimum");
  const draft=one("#draft");
  const approval=one(".approval input");
  const send=one(".practice-actions .advance");
  const receipt=one("#receipt");
  const buyers=[
    {name:"雪岭经销", type:"滑雪用品经销商", units:800, role:"采购经理"},
    {name:"山谷户外", type:"连锁户外店", units:200, role:"雪具类目买手"},
    {name:"北坡运动", type:"运动用品经销商", units:null, role:"采购负责人"}
  ];
  const actions={
    inquiry:"暂停自动跟进，交给业务员。确认镜片规格、收样地址和期望日期，再核实样品费用、运费与交期。这是询盘，订单仍待确认。",
    quiet:"先等约定的跟进时间。届时复查联系许可、回复和退订记录，条件仍满足才提醒业务员跟进一次。",
    rejected:"结束这次跟进，记录本季采购已完成。只有对方明确愿意下季再谈，才安排提醒。",
    bounce:"停止向这个地址发送，标记为无效。检查地址记录，保留公司线索，暂不判断其采购意向。",
    stop:"取消排队中的后续邮件，把该地址加入停发名单。再次导入同一地址时，仍然拦截。"
  };
  function showStage(index) {
    if (index===2) {
      approval.checked=false;
      send.disabled=true;
    }
    stages.forEach((stage,i)=>stage.hidden=i!==index);
    steps.forEach((step,i)=>{
      if(i===index) step.setAttribute("aria-current","step");
      else step.removeAttribute("aria-current");
    });
    const heading=stages[index].querySelector("h3");
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    slide.scrollTop=0;
  }
  function review(buyer) {
    one(".recipient").textContent=buyer.name+" · "+buyer.role+" · 单款意向 "+buyer.units+" 副";
    draft.value=`Subject: Private-label ski goggles for your winter range

Hi,

Thanks for meeting us at the trade fair. You mentioned an initial run of ${buyer.units} pairs of ski goggles. Our minimum is ${minimum.value} pairs per model. Would you like a short catalogue and sample options?

Best,
Lin`;
    showStage(2);
  }
  function compare() {
    const list=one(".buyers");
    list.replaceChildren();
    for(const buyer of buyers) {
      const eligible=buyer.units!==null && buyer.units>=Number(minimum.value);
      const quantity=buyer.units ? buyer.units+" 副" : "数量未知";
      let result="待核实 · 先确认单款采购量";
      if(eligible) result="符合起订量 · 审核邮件 →";
      else if(buyer.units) result="暂缓 · 低于 "+minimum.value+" 副起订量";
      const card=document.createElement(eligible ? "button" : "div");
      card.innerHTML=`<b>${buyer.name} · ${quantity}</b><span>${buyer.type}</span><strong>${result}</strong>`;
      if(eligible) card.addEventListener("click",()=>review(buyer));
      list.append(card);
    }
    showStage(1);
  }
  stages[0].querySelector(".advance").addEventListener("click",compare);
  draft.addEventListener("input",()=>{
    approval.checked=false;
    send.disabled=true;
  });
  approval.addEventListener("change",()=>send.disabled=!approval.checked || !draft.value.trim());
  const decide=()=>one(".decision").textContent=actions[receipt.value];
  receipt.addEventListener("change",decide);
  send.addEventListener("click",()=>{
    one(".sent-draft p").textContent=draft.value;
    one(".sent-draft").open=false;
    receipt.selectedIndex=0;
    decide();
    showStage(3);
  });
  all(".previous").forEach((button,i)=>button.addEventListener("click",()=>showStage(i)));
  one(".restart").addEventListener("click",()=>{
    minimum.selectedIndex=0;
    showStage(0);
  });
  steps[0].setAttribute("aria-current","step");
}

function showDetail(item) {
  if (item.id===activeProject && reader.open) return;
  galleryObserver?.disconnect();
  const list=explorations.includes(item) ? explorations : projects;
  const next=list[(list.indexOf(item)+1)%list.length];
  const heading=`<h2 id="case-name">${item.title}</h2>`;
  const introText=`<p class="case-intro">${item.intro}</p>`;
  const intro=item.illustration
    ? `<div class="illustrated-intro">${picture(item.illustration[0],"",item.illustration[1],"high")}${introText}</div>`
    : introText;
  const contribution=item.contribution ? `<p class="contribution">${item.contribution}</p>` : "";
  const action=item.link
    ? `<div class="case-actions"><a class="btn primary" href="${item.link[1]}" target="_blank" rel="noopener">${item.link[0]}${arrow}</a></div>`
    : "";
  const story=one("#story-"+item.id)?.innerHTML || "";
  const context=contribution+mediaFor(item);
  const screens=galleryFor(item)+story;
  const body=(story || item.preview) ? screens+context : context+screens;
  const tour=item.modules ? productTour(item.modules) : "";
  const nextAction=`<button class="next" data-case="${next.id}">
    ${list===projects?"下一个产品":"下一个项目"}<strong>${next.title}${arrow}</strong>
  </button>`;
  activeProject=item.id;
  caseBody.dataset.project=item.id;
  caseBody.innerHTML=heading+intro+body+caseNotes(item)+action+tour+nextAction;
  if(item.interactive) setupBuyerPractice();
  if(!reader.open) reader.showModal();
  one(".close").focus({preventScroll:true});
  slide.scrollTop=0;
  setupGallery();
  setupPreviews(item);
  if(item.modules) {
    const social=one("#stock-social").content.cloneNode(true);
    social.querySelector(".account-list").innerHTML=profile.accounts.map(([platform,handle]) =>
      `<button class="account" aria-label="复制${platform} ${handle}" title="复制${platform}">
        <small>${platform}</small><b>${handle}</b><i class="copy"></i>
      </button>`
    ).join("");
    one(".next").before(social);
    all(".account").forEach((btn,i)=>btn.addEventListener("click",()=>copyText(profile.accounts[i][1],profile.accounts[i][0])));
    one(".copy-handle").addEventListener("click", e => copyText(e.currentTarget.textContent, "抖音账号名"));
    one(".douyin-id").addEventListener("click", () => copyText(one(".douyin-id b").textContent, "抖音号"));
  }
}

function route() {
  if (viewer.open) viewer.close();
  const hash=location.hash;
  if(hash==="#growth") {
    showDetail(projects[0]);
    one(".stock-social").open=true;
    slide.scrollTop=one(".stock-social").offsetTop-28;
    return;
  }
  const item=allCases.find(p=>hash==="#case/"+p.id);
  if(item) return showDetail(item);
  if(reader.open) {
    galleryObserver?.disconnect();
    reader.close();
    caseBody.replaceChildren();
    activeProject="";
    fromPortfolio=false;
    lastTrigger?.focus({preventScroll:true});
    lastTrigger=null;
  }
}
function openProject(id,el) {
  if(!reader.open) {
    lastTrigger=el;
    fromPortfolio=true;
    history.pushState(null,"","#case/"+id);
  } else history.replaceState(null,"","#case/"+id);
  route();
}
function closeProject(){
  if(fromPortfolio) history.back();
  else {
    const section=explorations.some(item=>item.id===activeProject) ? "#explore" : "#work";
    history.replaceState(null,"",section);
    route();
    one(section).scrollIntoView();
  }
}
document.addEventListener("click",e=>{
  const btn=e.target.closest("[data-case]");
  if(btn) openProject(btn.dataset.case,btn);
});
reader.addEventListener("cancel",e=>{e.preventDefault();closeProject()});
reader.addEventListener("click",e=>{if(e.target===reader)closeProject()});
one(".close").addEventListener("click",closeProject);
window.addEventListener("hashchange",route);
window.addEventListener("popstate",route);

function toast(message){
  const el=one(".toast");
  (reader.open ? reader : document.body).append(el);
  el.textContent=message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove("show"),2300);
}
async function copyText(value,label){
  try{
    await navigator.clipboard.writeText(value);
  }catch{
    const field=document.createElement("textarea");
    field.value=value;
    field.style.position="fixed";
    field.style.opacity=0;
    (reader.open ? reader : document.body).append(field);
    field.select();
    let copied=false;
    try { copied=document.execCommand("copy"); } catch { copied=false; }
    field.remove();
    if(!copied){
      window.prompt("请复制"+label,value);
      return;
    }
  }
  toast(label+"已复制");
}
one(".timeline").innerHTML=profile.roles.map(([date,org,title,content,extra])=>{
  const more=extra ? one("#entry-"+extra).innerHTML : "";
  const logo=profile.logos[org] ? `<img loading="lazy" decoding="async" src="${profile.logos[org]}" alt="">` : "";
  return `<article>
    <time>${date}</time><div><h3>${org}${logo}</h3><small>${title}</small></div>
    ${content ? `<div class="role-story"><p>${content}</p>${more}</div>` : ""}
  </article>`;
}).join("");
one(".reach").innerHTML='<a class="btn" href="mailto:'+profile.email+'">'+profile.email+arrow+'</a><button class="copy-mail">复制邮箱</button>';
one(".copy-mail").addEventListener("click",()=>copyText(profile.email,"邮箱"));
markSection();
route();
