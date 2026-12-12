    // =========================================================
    // C++ PACKET BUFFER VISUALIZER (STL + SCALE + OS/NETWORK)
    // =========================================================
    (function initCppVisualizer() {
      const opsEl = document.getElementById("cppOps");
      const refNoteEl = document.getElementById("cppRefNote");
      const stepDescEl = document.getElementById("cppStepDesc");
      const stackPtrEl = document.getElementById("cppStackPtr");
      const stackSizeEl = document.getElementById("cppStackSize");
      const stackElemsEl = document.getElementById("cppStackElems");
      const uniquePtrEl = document.getElementById("cppUniquePtr");
      const widthRowEl = document.getElementById("cppWidthRow");
      const heapAddrEl = document.getElementById("cppHeapAddr");
      const heapStateEl = document.getElementById("cppHeapState");
      const capBarEl = document.getElementById("cppCapBar");
      const reallocsEl = document.getElementById("cppReallocs");
      const pagesEl = document.getElementById("cppPages");
      const copiedEl = document.getElementById("cppCopied");
      const latencyEl = document.getElementById("cppLatency");
      const runScaleBtn = document.getElementById("cppRunScaleBtn");
      const resetBtn = document.getElementById("cppResetBtn");
      const lessonBadgeEl = document.getElementById("cppLessonBadge");
      const lessonTextEl = document.getElementById("cppLessonText");
      const nicSpecEl = document.getElementById("cppNicSpec");
      const osSpecEl = document.getElementById("cppOsSpec");
      const nicOpsEl = document.getElementById("cppNicOps");
      const osSyscallsEl = document.getElementById("cppOsSyscalls");
      const stackHeapViewEl = document.getElementById("cppStackHeapView");
      const byteMapViewEl = document.getElementById("cppByteMapView");
      const byteUnitEl = document.getElementById("cppByteUnit");
      const byteRangeEl = document.getElementById("cppByteRange");
      const byteRowsEl = document.getElementById("cppByteRows");
      const glossaryTileEl = document.getElementById("cppGlossaryTile");
      const glossaryTermEl = document.getElementById("cppGlossaryTerm");
      const glossaryBodyEl = document.getElementById("cppGlossaryBody");
      const glossaryCloseBtn = document.getElementById("cppGlossaryCloseBtn");
      const flowCanvas = document.getElementById("cppFlowCanvas");
      const fctx = flowCanvas.getContext("2d");

      let activeStl = "vector";
      let activeMidView = "stackheap";
      let elemBits = 8;
      let scaleCount = 10;
      let mtuBytes = 1500;
      let lastAction = "init";
      let bufSize = 0;
      let bufCap = 0;
      let heapAddr = 0x55a000;
      let uniqueAddr = null;
      let reallocs = 0;
      let bytesCopied = 0;
      let nicOps = 0;
      let osSyscalls = 0;
      let flowPackets = [];
      let lastFlowTime = performance.now();

      const GLOSSARY_DEFS = {
        nic_mtu: {
          title: "NIC MTU (Maximum Transmission Unit)",
          body: "<strong>Largest frame payload</strong> a network card transmits without splitting (Standard Ethernet = <code>1500B</code>, Jumbo Frame = <code>9000B</code>). Larger MTUs pack up to 6× more data per interrupt and syscall."
        },
        rx_ring: {
          title: "RX Ring Buffer (2048 descriptors)",
          body: "A circular queue of memory descriptors shared between the <strong>NIC</strong> and <strong>OS Kernel</strong>. The NIC writes incoming packets straight into these pre-allocated slots before notifying the CPU."
        },
        os_page: {
          title: "OS Page (4096 B / 4 KB)",
          body: "The smallest block of virtual memory the OS Kernel maps to physical RAM. A <code>9000B Jumbo</code> frame spans <code>3</code> pages, and touching uninitialized memory via <code>resize()</code> faults in every page."
        },
        sk_buff: {
          title: "sk_buff (Socket Kernel Buffer)",
          body: "The Linux kernel's per-packet struct (~<code>256B</code> header + payload pointers). <code>recv()</code> copies payload bytes out of kernel <code>sk_buff</code> memory into your user-space Heap."
        },
        nic_irq: {
          title: "NIC IRQs (Hardware Interrupts)",
          body: "Signals sent by the network card to wake the CPU when packets arrive in the RX Ring. At 1M packets, fewer/larger frames (or interrupt coalescing) drastically cut CPU context-switch overhead."
        },
        dma_ops: {
          title: "DMA Ops (Direct Memory Access)",
          body: "Hardware transfers where the NIC writes incoming frame bytes directly into RAM (<code>RX Ring</code>) without tying up the CPU to copy each byte."
        },
        os_syscall: {
          title: "OS Syscalls (recv / send / mmap)",
          body: "Transitions from user-space C++ into the OS Kernel. Each <code>recv()</code> or <code>mmap()</code> (during a <code>std::vector</code> reallocation) pays kernel-boundary overhead—why batching and <code>reserve()</code> matter at scale."
        },
        uint_types: {
          title: "Fixed-Width Integers (uint8_t .. uint64_t)",
          body: "From <code>&lt;cstdint&gt;</code>: <code>uint8_t</code> = 8 bits (1B), <code>uint16_t</code> = 16 bits (2B), <code>uint32_t</code> = 32 bits (4B), <code>uint64_t</code> = 64 bits (8B). Choosing the exact width controls alignment, cache density, and elements per MTU."
        },
        raii: {
          title: "RAII (Resource Acquisition Is Initialization)",
          body: "C++'s core ownership rule: tie a Heap allocation's lifetime to a Stack object (<code>std::vector</code> or <code>std::unique_ptr</code>). When the Stack frame exits, the destructor automatically frees the Heap memory—zero leaks."
        },
        memcpy: {
          title: "memcpy & Reallocation Cost",
          body: "When <code>std::vector</code> outgrows its capacity, it allocates a 2× larger Heap block, calls <code>memcpy</code> to copy every existing byte over, and frees the old block—invalidating all previous pointers/iterators."
        },
        page_fault: {
          title: "OS Page Fault (Lazy Physical Mapping)",
          body: "<code>reserve()</code> only reserves virtual address range; physical RAM pages aren't mapped until first write (<code>push_back</code> or <code>resize</code>), which triggers a minor page fault into the OS Kernel."
        }
      };

      function openGlossary(key) {
        const entry = GLOSSARY_DEFS[key];
        if (!entry) return;
        glossaryTermEl.textContent = entry.title;
        glossaryBodyEl.innerHTML = entry.body;
        glossaryTileEl.classList.remove("is-hidden");
      }

      glossaryCloseBtn.addEventListener("click", () => {
        glossaryTileEl.classList.add("is-hidden");
      });

      document.addEventListener("click", (e) => {
        const btn = e.target.closest(".glossary-term");
        if (btn && btn.dataset.term) {
          openGlossary(btn.dataset.term);
        }
      });

      const STL_DOCS = {
        vector: {
          ops: [
            { id: "push", label: "recv() + push_back()" },
            { id: "reserve", label: "reserve(scale)" },
            { id: "resize", label: "resize(scale)" },
            { id: "shrink", label: "shrink_to_fit()" },
            { id: "move_vec", label: "std::move(buf) -> pkt" },
            { id: "clear", label: "clear()" }
          ],
          note: "<code>std::vector&lt;uint8_t&gt;</code> stores contiguous bytes on the Heap. Compare <code>reserve()</code> (capacity only) vs <code>resize()</code> (commits &amp; touches <button type=\"button\" class=\"glossary-term\" data-term=\"os_page\">OS Pages</button>), <code>shrink_to_fit()</code> (reclaims excess Heap), and <code>std::move(buf)</code> (O(1) pointer handoff to <code>unique_ptr</code>)."
        },
        unique_ptr: {
          ops: [
            { id: "make", label: "make_unique<Packet>()" },
            { id: "get", label: "get() -> inspect/send()" },
            { id: "move", label: "std::move() -> send()" },
            { id: "swap", label: "swap(other)" },
            { id: "release", label: "release()" },
            { id: "reset", label: "reset()" }
          ],
          note: "<code>std::unique_ptr&lt;Packet&gt;</code> owns a single Heap allocation with zero ref-count overhead. Reading socket size first via <code>MSG_PEEK</code> saves wasted <button type=\"button\" class=\"glossary-term\" data-term=\"nic_mtu\">NIC MTU</button> bytes, but adds a 2nd <button type=\"button\" class=\"glossary-term\" data-term=\"os_syscall\">syscall</button>; reading into a pre-reserved buffer is fastest."
        }
      };

      function fmtBytes(b) {
        if (b >= 1e6) return `${(b / 1e6).toFixed(2)} MB`;
        if (b >= 1e3) return `${(b / 1e3).toFixed(1)} KB`;
        return `${b} B`;
      }

      function spawnFlow(fromIdx, toIdx, color, label) {
        flowPackets.push({ from: fromIdx, to: toIdx, t: 0, color, label });
      }

      function resizeFlowCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = flowCanvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          flowCanvas.width = Math.round(rect.width * dpr);
          flowCanvas.height = Math.round(rect.height * dpr);
          fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
      window.addEventListener("resize", resizeFlowCanvas);
      onResizeCppHook = resizeFlowCanvas;

      function renderByteMap() {
        // 8 rows x 16 cols = 128 cells (0x00 .. 0x7f), dynamically scaled to fit current scale/capacity
        const TOTAL_CELLS = 128;
        const maxNeeded = Math.max(bufCap, scaleCount * mtuBytes, 128);
        let cellBytes = 1;
        if (maxNeeded > 128 * 1024 * 64) cellBytes = 1048576; // 1 MB
        else if (maxNeeded > 128 * 4096) cellBytes = 65536;   // 64 KB
        else if (maxNeeded > 128 * 64) cellBytes = 4096;      // 4 KB OS Page
        else if (maxNeeded > 128) cellBytes = 64;             // 64 B

        byteUnitEl.textContent = `1 cell = ${fmtBytes(cellBytes)}`;
        byteRangeEl.textContent = `0x00 .. 0x7f (N=${fmtBytes(TOTAL_CELLS * cellBytes)})`;

        const stackCells = 3; // 24B vector handle + 8B unique_ptr
        const freedCells = Math.min(28, reallocs * 4);
        const heapStart = stackCells + freedCells;
        const usedCells = bufSize > 0 ? Math.max(1, Math.min(TOTAL_CELLS - heapStart, Math.ceil(bufSize / cellBytes))) : 0;
        const capCells = bufCap > 0 ? Math.max(usedCells, Math.min(TOTAL_CELLS - heapStart, Math.ceil(bufCap / cellBytes))) : 0;
        const pktCells = uniqueAddr ? Math.max(1, Math.min(4, Math.ceil(mtuBytes / cellBytes))) : 0;
        const pktStart = Math.min(TOTAL_CELLS - pktCells, heapStart + capCells + 2);

        let html = "";
        for (let r = 0; r < 8; r++) {
          const rowHex = `0x${(r * 16).toString(16).padStart(2, "0")}`;
          html += `<div class="cpp-byte-row"><span class="cpp-byte-addr">${rowHex}</span>`;
          for (let c = 0; c < 16; c++) {
            const idx = r * 16 + c;
            const addrHex = `0x${idx.toString(16).padStart(2, "0")}`;
            let cls = "cpp-byte-cell";
            let role = "Unallocated";
            if (idx < stackCells) {
              cls += " is-stack";
              role = "Stack Handle";
            } else if (idx < stackCells + freedCells) {
              cls += " is-freed";
              role = "Freed Realloc Block";
            } else if (idx >= heapStart && idx < heapStart + usedCells) {
              cls += " is-used";
              role = "Vector Used";
            } else if (idx >= heapStart + usedCells && idx < heapStart + capCells) {
              cls += " is-reserved";
              role = "Vector Reserved Cap";
            } else if (uniqueAddr && idx >= pktStart && idx < pktStart + pktCells) {
              cls += " is-pkt";
              role = "unique_ptr<Packet>";
            }
            html += `<span class="${cls}" title="${addrHex} • ${role}"></span>`;
          }
          html += `</div>`;
        }
        byteRowsEl.innerHTML = html;
      }

      function renderCppUI(noteOverride) {
        const doc = STL_DOCS[activeStl];
        const elemBytes = elemBits / 8;
        const vecTab = document.querySelector(".cpp-subtab[data-stl='vector']");
        if (vecTab) vecTab.textContent = `std::vector<uint${elemBits}_t>`;

        document.querySelectorAll(".cpp-subtab[data-stl]").forEach((el) => {
          el.classList.toggle("is-active", el.dataset.stl === activeStl);
        });
        document.querySelectorAll(".cpp-midtab").forEach((el) => {
          el.classList.toggle("is-active", el.dataset.midview === activeMidView);
        });
        stackHeapViewEl.classList.toggle("is-hidden", activeMidView !== "stackheap");
        byteMapViewEl.classList.toggle("is-hidden", activeMidView !== "bytemap");
        if (widthRowEl) widthRowEl.style.display = activeStl === "vector" ? "flex" : "none";
        document.querySelectorAll(".cpp-width-btn").forEach((el) => {
          el.classList.toggle("is-active", Number(el.dataset.bits) === elemBits);
        });
        document.querySelectorAll(".cpp-scale-btn:not(.cpp-mtu-btn):not(.cpp-width-btn)").forEach((el) => {
          el.classList.toggle("is-active", Number(el.dataset.scale) === scaleCount);
        });
        document.querySelectorAll(".cpp-mtu-btn").forEach((el) => {
          el.classList.toggle("is-active", Number(el.dataset.mtu) === mtuBytes);
        });

        opsEl.innerHTML = doc.ops.map((op) =>
          `<button type="button" class="cpp-op-btn" data-op="${op.id}">${op.label}</button>`
        ).join("");

        opsEl.querySelectorAll(".cpp-op-btn").forEach((btn) => {
          btn.addEventListener("click", () => runOp(btn.dataset.op));
        });

        refNoteEl.innerHTML = noteOverride || doc.note;
        const addrHex = `0x${heapAddr.toString(16)}`;
        stackPtrEl.textContent = bufCap > 0 ? addrHex : "nullptr";
        const elemCount = Math.floor(bufSize / elemBytes);
        stackSizeEl.textContent = `${fmtBytes(bufSize)} / ${fmtBytes(bufCap)}`;
        if (stackElemsEl) stackElemsEl.textContent = `${elemCount.toLocaleString()} × uint${elemBits}_t (${elemBytes}B)`;
        uniquePtrEl.textContent = uniqueAddr ? `0x${uniqueAddr.toString(16)}` : "nullptr";
        heapAddrEl.textContent = bufCap > 0 ? addrHex : "unallocated";
        heapStateEl.textContent = bufCap > 0 ? `${Math.round((bufSize / bufCap) * 100)}% used` : "empty";
        capBarEl.style.width = bufCap > 0 ? `${Math.min(100, (bufSize / bufCap) * 100)}%` : "0%";

        const pages = Math.ceil(bufCap / 4096);
        const latencyMs = (reallocs * 0.015 + bytesCopied / 8e6 + osSyscalls * 0.0004).toFixed(2);
        reallocsEl.textContent = String(reallocs);
        pagesEl.textContent = String(pages);
        copiedEl.textContent = fmtBytes(bytesCopied);
        latencyEl.textContent = `${latencyMs} ms`;
        nicSpecEl.textContent = `${mtuBytes}B • 2048 desc`;
        osSpecEl.textContent = `4096B • ${mtuBytes > 4096 ? Math.ceil(mtuBytes / 4096) + " pg/pkt" : "256B hdr"}`;
        nicOpsEl.textContent = nicOps.toLocaleString();
        osSyscallsEl.textContent = osSyscalls.toLocaleString();

        renderByteMap();
        updateLesson(pages);
      }

      function gt(key, label) {
        return `<button type="button" class="glossary-term" data-term="${key}">${label}</button>`;
      }

      function updateLesson(pages) {
        const scaleLabel = scaleCount.toLocaleString();
        const neededBytes = fmtBytes(scaleCount * mtuBytes);
        const reserved = bufCap >= scaleCount * mtuBytes;
        const mtuLabel = mtuBytes === 9000 ? "9000B Jumbo" : `${mtuBytes}B`;

        if (activeStl === "vector") {
          lessonBadgeEl.textContent = `vector<uint${elemBits}_t> • ${scaleLabel} × ${mtuLabel}`;
          if (lastAction === "reserve") {
            lessonTextEl.innerHTML = `<strong>Pre-Allocation Win (${mtuLabel}):</strong> Calling <code>reserve(${scaleLabel})</code> reserves <code>${fmtBytes(bufCap)}</code> (${pages} × ${gt("os_page", "4KB OS pages")}) upfront without triggering ${gt("page_fault", "page faults")} yet. User-space Heap needs <strong>0 reallocations</strong>.`;
          } else if (lastAction === "resize") {
            lessonTextEl.innerHTML = `<strong>Committed Pages vs. Capacity:</strong> Unlike <code>reserve()</code>, <code>resize(${scaleLabel})</code> zero-initializes all <code>${fmtBytes(bufSize)}</code> immediately—forcing a ${gt("page_fault", "page fault")} on all <code>${pages}</code> physical 4KB pages right now.`;
          } else if (lastAction === "shrink") {
            lessonTextEl.innerHTML = `<strong>Reclaiming Excess Heap:</strong> <code>shrink_to_fit()</code> allocates a tight <code>${fmtBytes(bufCap)}</code> block, ${gt("memcpy", "copies")} <code>${fmtBytes(bufSize)}</code>, and frees the oversized Heap buffer back to the OS allocator.`;
          } else if (lastAction === "move_vec") {
            lessonTextEl.innerHTML = `<strong>O(1) Container Handoff:</strong> <code>std::move(buf)</code> transfers the entire Heap buffer pointer directly into <code>unique_ptr&lt;Packet&gt;</code> (<code>0x${(uniqueAddr || 0x55a000).toString(16)}</code>) by moving <strong>24 bytes</strong> on the Stack—zero ${gt("memcpy", "memcpy")}!`;
          } else if (lastAction === "clear") {
            lessonTextEl.innerHTML = `<strong>Buffer Reuse Pattern:</strong> <code>clear()</code> resets <code>size = 0</code> on the Stack while keeping <code>capacity = ${fmtBytes(bufCap)}</code> on the Heap—avoiding repeated ${gt("os_syscall", "OS syscalls")} across bursts.`;
          } else if (lastAction === "burst") {
            lessonTextEl.innerHTML = reserved && reallocs <= 1
              ? `<strong>Reserved Burst (${scaleLabel} × ${mtuLabel}):</strong> All <code>${neededBytes}</code> landed in 1 contiguous Heap block (${pages} ${gt("os_page", "OS pages")}) across <code>${nicOps.toLocaleString()}</code> ${gt("dma_ops", "DMA ops")} and <code>${osSyscalls.toLocaleString()}</code> ${gt("os_syscall", "OS syscalls")}.`
              : `<strong>Scale + MTU Impact:</strong> Growing dynamically for <code>${scaleLabel}</code> × <code>${mtuLabel}</code> packets triggered <code>${reallocs}</code> reallocs and ${gt("memcpy", "copied")} <code>${fmtBytes(bytesCopied)}</code> across <code>${pages}</code> ${gt("os_page", "4KB pages")}.`;
          } else if (lastAction === "push") {
            lessonTextEl.innerHTML = `<strong>Kernel → User Copy (${mtuLabel}):</strong> Each <code>recv()</code> ${gt("os_syscall", "syscall")} pulls ${mtuBytes}B from the OS ${gt("sk_buff", "sk_buff")} (${Math.ceil(mtuBytes / 4096)} ${gt("os_page", "OS page")}/pkt) into your Heap as ${gt("uint_types", `uint${elemBits}_t`)} elements.`;
          } else {
            lessonTextEl.innerHTML = `<strong>Contiguous ${gt("uint_types", `uint${elemBits}_t`)} Buffer &amp; ${gt("nic_mtu", "NIC MTU")}:</strong> Standard Ethernet is <code>1500B</code>, while <code>9000B Jumbo</code> packs 6× more payload per ${gt("nic_irq", "NIC IRQ")}/${gt("os_syscall", "syscall")} (spanning 3 × ${gt("os_page", "4KB OS pages")}). Compare <code>Run Scale Burst</code> with vs. without <code>reserve()</code>!`;
          }
        } else {
          lessonBadgeEl.textContent = `unique_ptr • ${scaleLabel} × ${mtuLabel}`;
          if (lastAction === "make") {
            lessonTextEl.innerHTML = `<strong>${gt("raii", "RAII")} Ownership (${mtuLabel}):</strong> <code>make_unique&lt;Packet&gt;()</code> allocates one <code>${mtuBytes}B</code> Heap block (<code>0x${(uniqueAddr || 0x55c040).toString(16)}</code>) bound to the Stack frame. Note: guessing worst-case ${gt("nic_mtu", "NIC MTU")} wastes Heap if a 64B frame arrives.`;
          } else if (lastAction === "get") {
            lessonTextEl.innerHTML = `<strong>Non-Owning Borrow:</strong> <code>pkt.get()</code> passes a raw <code>Packet*</code> to inspect headers or call a C socket API while keeping ${gt("raii", "RAII")} ownership on your Stack frame—no copy and no premature <code>delete</code>.`;
          } else if (lastAction === "swap") {
            lessonTextEl.innerHTML = `<strong>O(1) Pointer Swap:</strong> <code>pkt.swap(other)</code> exchanges two 8-byte Stack addresses (now <code>0x${(uniqueAddr || 0x55c080).toString(16)}</code>) in a single CPU instruction—ideal for double-buffering ${gt("rx_ring", "NIC RX")} packets.`;
          } else if (lastAction === "release") {
            lessonTextEl.innerHTML = `<strong>Manual Ownership Escape:</strong> <code>pkt.release()</code> sets your Stack <code>unique_ptr</code> to <code>nullptr</code> <em>without</em> freeing the Heap block—handing raw <code>delete</code> responsibility to an ${gt("os_syscall", "OS/C callback")}.`;
          } else if (lastAction === "move") {
            lessonTextEl.innerHTML = `<strong>Zero-Copy Network Handoff:</strong> <code>std::move(pkt)</code> hands the <code>${mtuBytes}B</code> payload to the OS socket <code>send()</code> queue by moving just <strong>8 bytes</strong> (one pointer)—zero ${gt("memcpy", "memcpy")}!`;
          } else if (lastAction === "reset") {
            lessonTextEl.innerHTML = `<strong>Deterministic Free:</strong> <code>pkt.reset()</code> immediately returns the <code>${mtuBytes}B</code> Heap block to the OS allocator with zero GC pause.`;
          } else {
            lessonTextEl.innerHTML = `<strong>Smart Pointers at Scale:</strong> <code>std::unique_ptr</code> enforces ${gt("raii", "RAII")} with <strong>zero overhead</strong> over a raw pointer and lets you move <code>${mtuLabel}</code> packets across threads or socket queues without copying payload bytes.`;
          }
        }
      }

      function runOp(opId) {
        lastAction = opId;
        if (opId === "push") {
          const addBytes = mtuBytes;
          nicOps += 1;
          osSyscalls += 1;
          if (bufSize + addBytes > bufCap) {
            const nextCap = Math.max(2048, bufCap === 0 ? Math.max(2048, mtuBytes * 2) : bufCap * 2);
            bytesCopied += bufSize;
            bufCap = nextCap;
            heapAddr += 0x1000;
            reallocs += 1;
            osSyscalls += 1;
            stepDescEl.textContent = `Realloc #${reallocs}: OS mapped ${fmtBytes(bufCap)} -> copied ${fmtBytes(bufSize)}`;
            spawnFlow(1, 2, "#fdba74", "mmap+copy");
          } else {
            stepDescEl.textContent = `NIC (${mtuBytes}B) -> OS sk_buff -> Heap (${fmtBytes(bufSize + addBytes)})`;
          }
          bufSize += addBytes;
          spawnFlow(0, 1, "#93c5fd", `NIC ${mtuBytes}B`);
          spawnFlow(1, 2, "#86efac", `${mtuBytes}B`);
        } else if (opId === "reserve") {
          const needed = scaleCount * mtuBytes;
          if (needed > bufCap) {
            bytesCopied += bufSize;
            bufCap = needed;
            heapAddr += 0x2000;
            reallocs += 1;
            osSyscalls += 1;
            spawnFlow(1, 2, "#86efac", `reserve(${fmtBytes(needed)})`);
          }
          stepDescEl.textContent = `Pre-reserved ${fmtBytes(bufCap)} (${Math.ceil(bufCap / 4096)} OS pages) — 0 future reallocs`;
        } else if (opId === "resize") {
          const needed = scaleCount * mtuBytes;
          if (needed > bufCap) {
            bytesCopied += bufSize;
            bufCap = needed;
            heapAddr += 0x2000;
            reallocs += 1;
            osSyscalls += 1;
          }
          bufSize = needed;
          osSyscalls += Math.ceil(needed / 4096);
          stepDescEl.textContent = `resize(${scaleCount.toLocaleString()}): committed ${fmtBytes(bufSize)} across ${Math.ceil(bufCap / 4096)} OS pages`;
          spawnFlow(3, 2, "#93c5fd", "zero-init");
        } else if (opId === "shrink") {
          if (bufCap > bufSize) {
            bytesCopied += bufSize;
            bufCap = bufSize;
            if (bufCap > 0) heapAddr += 0x1000;
            reallocs += 1;
            osSyscalls += 1;
            spawnFlow(2, 1, "#fdba74", "free excess");
          }
          stepDescEl.textContent = `shrink_to_fit(): capacity tightened to ${fmtBytes(bufCap)}`;
        } else if (opId === "move_vec") {
          if (bufCap === 0) {
            bufCap = Math.max(2048, mtuBytes);
            bufSize = mtuBytes;
          }
          uniqueAddr = heapAddr;
          bufSize = 0;
          bufCap = 0;
          heapAddr += 0x1000;
          stepDescEl.textContent = `std::move(buf) -> unique_ptr 0x${uniqueAddr.toString(16)} (O(1) 24B Stack move)`;
          spawnFlow(3, 2, "#fde047", "move buf");
        } else if (opId === "clear") {
          bufSize = 0;
          stepDescEl.textContent = "buf.clear(): size=0, capacity kept in Heap (zero OS syscalls)";
        } else if (opId === "make") {
          uniqueAddr = (uniqueAddr || 0x55c000) + 0x40;
          stepDescEl.textContent = `std::make_unique<Packet>(${mtuBytes}B) -> 0x${uniqueAddr.toString(16)}`;
          spawnFlow(3, 2, "#86efac", `${mtuBytes}B Pkt`);
        } else if (opId === "get") {
          if (!uniqueAddr) uniqueAddr = 0x55c040;
          osSyscalls += 1;
          stepDescEl.textContent = `pkt.get() -> borrowed 0x${uniqueAddr.toString(16)} for OS send() without moving ownership`;
          spawnFlow(2, 1, "#93c5fd", "borrow*");
        } else if (opId === "swap") {
          uniqueAddr = uniqueAddr ? (uniqueAddr ^ 0x80) : 0x55c0c0;
          stepDescEl.textContent = `pkt.swap(other) -> O(1) 8B Stack pointer swap to 0x${uniqueAddr.toString(16)}`;
          spawnFlow(3, 2, "#86efac", "swap 8B");
        } else if (opId === "release") {
          const oldAddr = uniqueAddr ? `0x${uniqueAddr.toString(16)}` : "0x55c040";
          uniqueAddr = null;
          stepDescEl.textContent = `pkt.release() -> yielded raw ${oldAddr} (Stack=nullptr, Heap still live)`;
          spawnFlow(3, 1, "#ef4444", "raw*");
        } else if (opId === "move") {
          if (!uniqueAddr) uniqueAddr = 0x55c040;
          nicOps += 1;
          osSyscalls += 1;
          stepDescEl.textContent = `std::move(pkt): zero-copy 8B pointer -> OS socket send(${mtuBytes}B)`;
          spawnFlow(3, 1, "#fde047", "8B move");
          spawnFlow(1, 0, "#fdba74", `NIC ${mtuBytes}B`);
          uniqueAddr = null;
        } else if (opId === "reset") {
          uniqueAddr = null;
          stepDescEl.textContent = "pkt.reset(): Heap Packet freed back to OS allocator";
        }
        renderCppUI();
      }

      function runScaleBurst() {
        lastAction = "burst";
        const needed = scaleCount * mtuBytes;
        const wasReserved = bufCap >= needed;
        nicOps += scaleCount;
        osSyscalls += scaleCount;
        if (wasReserved) {
          bufSize = needed;
          stepDescEl.textContent = `Scale ${scaleCount.toLocaleString()} × ${mtuBytes}B (Reserved): 0 extra reallocs!`;
          spawnFlow(0, 1, "#86efac", "DMA");
          spawnFlow(1, 2, "#86efac", "zero-realloc");
        } else {
          let cap = Math.max(2048, bufCap);
          let sz = bufSize;
          let addedReallocs = 0;
          let addedCopy = 0;
          while (sz < needed) {
            if (sz + mtuBytes > cap) {
              addedCopy += sz;
              cap = Math.max(2048, cap * 2);
              addedReallocs += 1;
            }
            sz = Math.min(needed, sz + Math.max(mtuBytes, cap - sz));
          }
          bufSize = needed;
          bufCap = cap;
          heapAddr += addedReallocs * 0x1000;
          reallocs += addedReallocs;
          osSyscalls += addedReallocs;
          bytesCopied += addedCopy;
          stepDescEl.textContent = `Scale ${scaleCount.toLocaleString()} × ${mtuBytes}B: ${addedReallocs} reallocs, ${fmtBytes(addedCopy)} copied!`;
          spawnFlow(0, 1, "#fdba74", "burst");
          spawnFlow(1, 2, "#ef4444", `${addedReallocs} reallocs`);
        }
        renderCppUI();
      }

      document.querySelectorAll(".cpp-subtab[data-stl]").forEach((tab) => {
        tab.addEventListener("click", () => {
          activeStl = tab.dataset.stl;
          lastAction = "init";
          renderCppUI();
        });
      });

      document.querySelectorAll(".cpp-midtab").forEach((tab) => {
        tab.addEventListener("click", () => {
          activeMidView = tab.dataset.midview;
          renderCppUI();
        });
      });

      document.querySelectorAll(".cpp-width-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          elemBits = Number(btn.dataset.bits);
          renderCppUI();
        });
      });

      document.querySelectorAll(".cpp-scale-btn:not(.cpp-mtu-btn):not(.cpp-width-btn)").forEach((btn) => {
        btn.addEventListener("click", () => {
          scaleCount = Number(btn.dataset.scale);
          renderCppUI();
        });
      });

      document.querySelectorAll(".cpp-mtu-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          mtuBytes = Number(btn.dataset.mtu);
          renderCppUI();
        });
      });

      runScaleBtn.addEventListener("click", runScaleBurst);

      resetBtn.addEventListener("click", () => {
        lastAction = "init";
        bufSize = 0;
        bufCap = 0;
        heapAddr = 0x55a000;
        uniqueAddr = null;
        reallocs = 0;
        bytesCopied = 0;
        nicOps = 0;
        osSyscalls = 0;
        flowPackets = [];
        stepDescEl.textContent = "std::vector<uint8_t> + std::unique_ptr<Packet>";
        renderCppUI();
      });

      function drawFlow(now) {
        const dt = Math.min(0.05, (now - lastFlowTime) / 1000);
        lastFlowTime = now;

        if (activeInnerApp === "cpp") {
          const w = flowCanvas.clientWidth;
          const h = flowCanvas.clientHeight;
          if (w && h) {
            fctx.clearRect(0, 0, w, h);

            const nodes = [
              { x: w * 0.14, y: h * 0.5, label: "NIC / Net", color: "#fdba74" },
              { x: w * 0.38, y: h * 0.5, label: "OS Kernel", sub: "sk_buff", color: "#93c5fd" },
              { x: w * 0.64, y: h * 0.5, label: "User Heap", sub: fmtBytes(bufCap), color: "#86efac" },
              { x: w * 0.88, y: h * 0.5, label: "Stack Ptr", sub: uniqueAddr ? "owned" : "buf", color: "#e2e8f0" }
            ];

            // Connection lines
            fctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
            fctx.lineWidth = 2;
            for (let i = 0; i < nodes.length - 1; i++) {
              fctx.beginPath();
              fctx.moveTo(nodes[i].x, nodes[i].y);
              fctx.lineTo(nodes[i + 1].x, nodes[i + 1].y);
              fctx.stroke();
            }

            // Nodes
            nodes.forEach((n) => {
              fctx.beginPath();
              fctx.roundRect(n.x - 42, n.y - 26, 84, 52, 10);
              fctx.fillStyle = "rgba(20, 28, 36, 0.9)";
              fctx.fill();
              fctx.strokeStyle = n.color;
              fctx.lineWidth = 1.5;
              fctx.stroke();

              fctx.fillStyle = "#f8fafc";
              fctx.font = "700 10px sans-serif";
              fctx.textAlign = "center";
              fctx.fillText(n.label, n.x, n.y - 3);
              if (n.sub) {
                fctx.fillStyle = n.color;
                fctx.font = "10px monospace";
                fctx.fillText(n.sub, n.x, n.y + 13);
              }
            });

            // Animated packets
            for (let i = flowPackets.length - 1; i >= 0; i--) {
              const p = flowPackets[i];
              p.t += dt * 1.4;
              if (p.t >= 1) {
                flowPackets.splice(i, 1);
                continue;
              }
              const a = nodes[p.from];
              const b = nodes[p.to];
              const px = a.x + (b.x - a.x) * p.t;
              const py = a.y + (b.y - a.y) * p.t - Math.sin(p.t * Math.PI) * 24;

              fctx.beginPath();
              fctx.arc(px, py, 6, 0, Math.PI * 2);
              fctx.fillStyle = p.color;
              fctx.fill();

              fctx.fillStyle = "#f8fafc";
              fctx.font = "700 9px monospace";
              fctx.fillText(p.label, px, py - 10);
            }
          }
        }
        requestAnimationFrame(drawFlow);
      }

      // Live Concurrent Clients <-> C++ epoll Server Animation
      const clientsCanvas = document.getElementById("cppClientsCanvas");
      const cctx = clientsCanvas.getContext("2d");
      const queueDepthEl = document.getElementById("cppQueueDepth");
      const serverStateEl = document.getElementById("cppServerState");
      const clientPackets = [];
      let clientSpawnTimer = 0;

      function resizeClientsCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = clientsCanvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          clientsCanvas.width = Math.round(rect.width * dpr);
          clientsCanvas.height = Math.round(rect.height * dpr);
          cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
      window.addEventListener("resize", resizeClientsCanvas);
      const prevCppResize = onResizeCppHook;
      onResizeCppHook = () => {
        if (prevCppResize) prevCppResize();
        resizeClientsCanvas();
      };

      function drawClientsLoop(now) {
        if (activeInnerApp === "cpp") {
          const w = clientsCanvas.clientWidth;
          const h = clientsCanvas.clientHeight;
          if (w && h) {
            cctx.clearRect(0, 0, w, h);

            const clients = [
              { x: w * 0.12, y: h * 0.22, label: "Client 10.0.0.12", color: "#93c5fd" },
              { x: w * 0.12, y: h * 0.50, label: "Client 10.0.0.27", color: "#86efac" },
              { x: w * 0.12, y: h * 0.78, label: "Client 10.0.0.44", color: "#fdba74" }
            ];
            const epollNode = { x: w * 0.48, y: h * 0.5, label: "C++ epoll() Loop", sub: `cap ${fmtBytes(bufCap)}` };
            const workerNode = { x: w * 0.84, y: h * 0.5, label: "Process & Reply", sub: uniqueAddr ? "zero-copy send()" : "parse -> send()" };

            // Spawn steady client traffic
            clientSpawnTimer -= 0.016;
            if (clientSpawnTimer <= 0) {
              const cIdx = Math.floor(Math.random() * clients.length);
              clientPackets.push({
                fromIdx: cIdx,
                phase: 0, // 0: client->epoll, 1: epoll->worker, 2: reply->client
                t: 0,
                color: clients[cIdx].color
              });
              clientSpawnTimer = scaleCount >= 10000 ? 0.16 : 0.42;
            }

            // Lines
            cctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
            cctx.lineWidth = 1.5;
            clients.forEach((c) => {
              cctx.beginPath();
              cctx.moveTo(c.x + 58, c.y);
              cctx.lineTo(epollNode.x - 64, epollNode.y);
              cctx.stroke();
            });
            cctx.beginPath();
            cctx.moveTo(epollNode.x + 64, epollNode.y);
            cctx.lineTo(workerNode.x - 58, workerNode.y);
            cctx.stroke();

            // Client boxes
            clients.forEach((c) => {
              cctx.beginPath();
              cctx.roundRect(c.x - 58, c.y - 12, 116, 24, 6);
              cctx.fillStyle = "rgba(20, 28, 36, 0.92)";
              cctx.fill();
              cctx.strokeStyle = c.color;
              cctx.stroke();
              cctx.fillStyle = "#f8fafc";
              cctx.font = "600 10px monospace";
              cctx.textAlign = "center";
              cctx.fillText(c.label, c.x, c.y + 3);
            });

            // Server epoll & worker nodes
            [epollNode, workerNode].forEach((n, idx) => {
              cctx.beginPath();
              cctx.roundRect(n.x - 64, n.y - 24, 128, 48, 10);
              cctx.fillStyle = "rgba(18, 28, 38, 0.95)";
              cctx.fill();
              cctx.strokeStyle = idx === 0 ? "#86efac" : "#fde047";
              cctx.lineWidth = 1.8;
              cctx.stroke();
              cctx.fillStyle = "#f8fafc";
              cctx.font = "700 10px sans-serif";
              cctx.fillText(n.label, n.x, n.y - 3);
              cctx.fillStyle = idx === 0 ? "#86efac" : "#fde047";
              cctx.font = "10px monospace";
              cctx.fillText(n.sub, n.x, n.y + 12);
            });

            // Update & draw packets
            const speedFactor = reallocs > 4 && bufCap < scaleCount * mtuBytes ? 0.014 : 0.028;
            for (let i = clientPackets.length - 1; i >= 0; i--) {
              const p = clientPackets[i];
              p.t += speedFactor;
              if (p.t >= 1) {
                p.t = 0;
                p.phase += 1;
                if (p.phase > 2) {
                  clientPackets.splice(i, 1);
                  continue;
                }
              }
              const cl = clients[p.fromIdx];
              let ax, ay, bx, by;
              if (p.phase === 0) {
                ax = cl.x + 58; ay = cl.y; bx = epollNode.x - 64; by = epollNode.y;
              } else if (p.phase === 1) {
                ax = epollNode.x + 64; ay = epollNode.y; bx = workerNode.x - 58; by = workerNode.y;
              } else {
                ax = epollNode.x - 64; ay = epollNode.y; bx = cl.x + 58; by = cl.y;
              }
              const px = ax + (bx - ax) * p.t;
              const py = ay + (by - ay) * p.t;
              cctx.beginPath();
              cctx.arc(px, py, 4.5, 0, Math.PI * 2);
              cctx.fillStyle = p.phase === 2 ? "#fde047" : p.color;
              cctx.fill();
            }

            if (queueDepthEl) queueDepthEl.textContent = `${clientPackets.length} pkts`;
            if (serverStateEl) {
              serverStateEl.textContent = reallocs > 4 ? "Backpressure (Reallocs)" : "epoll_wait :8080";
            }
          }
        }
        requestAnimationFrame(drawClientsLoop);
      }

      renderCppUI();
      requestAnimationFrame(drawFlow);
      requestAnimationFrame(drawClientsLoop);
    })();

