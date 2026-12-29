    // =========================================================
    // C++ PACKET BUFFER VISUALIZER (STL + SCALE + OS/NETWORK)
    // =========================================================
    (function initCppVisualizer() {
      const opsEl = document.getElementById("cppOps");
      const opsSlotStackHeapEl = document.getElementById("cppOpsSlotStackHeap");
      const opsSlotGrowthEl = document.getElementById("cppOpsSlotGrowth");
      const heapBoxEl = document.getElementById("cppHeapBox");
      const heapSlotStackHeapEl = document.getElementById("cppHeapSlotStackHeap");
      const heapSlotGrowthEl = document.getElementById("cppHeapSlotGrowth");
      const refNoteEl = document.getElementById("cppRefNote");
      const noteSlotStackHeapEl = document.getElementById("cppNoteSlotStackHeap");
      const noteSlotGrowthEl = document.getElementById("cppNoteSlotGrowth");
      const stepDescEl = document.getElementById("cppStepDesc");
      const stackPtrEl = document.getElementById("cppStackPtr");
      const stackSizeEl = document.getElementById("cppStackSize");
      const stackElemsEl = document.getElementById("cppStackElems");
      const uniquePtrEl = document.getElementById("cppUniquePtr");
      const heapAddrEl = document.getElementById("cppHeapAddr");
      const heapStateEl = document.getElementById("cppHeapState");
      const capBarEl = document.getElementById("cppCapBar");
      const reallocsEl = document.getElementById("cppReallocs");
      const pagesEl = document.getElementById("cppPages");
      const copiedEl = document.getElementById("cppCopied");
      const latencyEl = document.getElementById("cppLatency");
      const sumTypeEl = document.getElementById("cppSumType");
      const sumReallocsEl = document.getElementById("cppSumReallocs");
      const sumSyscallsEl = document.getElementById("cppSumSyscalls");
      const sumMtuEl = document.getElementById("cppSumMtu");
      const queueDepthEl = document.getElementById("cppQueueDepth");
      const serverStateEl = document.getElementById("cppServerState");
      const kernelSvg = document.getElementById("cppKernelSvg");
      const svgMtuLabelEl = document.getElementById("cppSvgMtuLabel");
      const burstSvg = document.getElementById("cppBurstSvg");
      const svgQueueLabelEl = document.getElementById("cppSvgQueueLabel");
      const svgQueueFillEl = document.getElementById("cppSvgQueueFill");
      const svgWorkerStateEl = document.getElementById("cppSvgWorkerState");
      const svgCostReallocEl = document.getElementById("cppSvgCostRealloc");
      const svgCostSyscallEl = document.getElementById("cppSvgCostSyscall");
      const svgCostMtuEl = document.getElementById("cppSvgCostMtu");
      const svgLegendReallocEl = document.getElementById("cppSvgLegendRealloc");
      const svgLegendSyscallEl = document.getElementById("cppSvgLegendSyscall");
      const svgLegendMtuEl = document.getElementById("cppSvgLegendMtu");
      const typesCodeEl = document.getElementById("cppTypesCode");
      const typesAsmEl = document.getElementById("cppTypesAsm");
      const typesAsmWidthEl = document.getElementById("cppTypesAsmWidth");
      const typesAsmAlignEl = document.getElementById("cppTypesAsmAlign");
      const runScaleBtn = document.getElementById("cppRunScaleBtn");
      const resetBtn = document.getElementById("cppResetBtn");
      const lessonBadgeEl = document.getElementById("cppLessonBadge");
      const lessonTextEl = document.getElementById("cppLessonText");
      const nicSpecEl = document.getElementById("cppNicSpec");
      const osSpecEl = document.getElementById("cppOsSpec");
      const nicOpsEl = document.getElementById("cppNicOps");
      const osSyscallsEl = document.getElementById("cppOsSyscalls");
      const byteUnitEl = document.getElementById("cppByteUnit");
      const byteRangeEl = document.getElementById("cppByteRange");
      const byteRowsEl = document.getElementById("cppByteRows");
      const glossaryTileEl = document.getElementById("cppGlossaryTile");
      const glossaryTermEl = document.getElementById("cppGlossaryTerm");
      const glossaryBodyEl = document.getElementById("cppGlossaryBody");
      const glossaryCloseBtn = document.getElementById("cppGlossaryCloseBtn");

      let activeTab = "types";
      let activeStl = "vector";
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
      let isBursting = false;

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
        const btn = e.target.closest(".glossary-term, #cppKernelSvg [data-term]");
        if (btn && btn.dataset.term) {
          openGlossary(btn.dataset.term);
        }
      });

      document.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const target = e.target.closest("#cppKernelSvg [data-term]");
        if (target && target.dataset.term) {
          e.preventDefault();
          openGlossary(target.dataset.term);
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
        if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
        if (b >= 1024) return `${(b / 1024).toFixed(1)} KB`;
        return `${b} B`;
      }

      function updateKernelSvg() {
        if (!kernelSvg) return;
        kernelSvg.classList.toggle("is-mtu-64", mtuBytes === 64);
        kernelSvg.classList.toggle("is-mtu-1500", mtuBytes === 1500);
        kernelSvg.classList.toggle("is-mtu-9000", mtuBytes === 9000);
        if (svgMtuLabelEl) svgMtuLabelEl.textContent = `${mtuBytes}B`;
      }

      function updateBurstSvg() {
        if (!burstSvg) return;
        const isWarn = isBursting && scaleCount === 10000;
        const isCrit = isBursting && scaleCount >= 1000000;
        burstSvg.classList.toggle("is-bursting", isBursting);
        burstSvg.classList.toggle("is-warn", isWarn);
        burstSvg.classList.toggle("is-crit", isCrit);

        if (svgQueueFillEl) {
          const fillW = !isBursting ? (nicOps > 0 ? 28 : 0) : (isCrit ? 228 : (isWarn ? 156 : 56));
          svgQueueFillEl.setAttribute("width", String(fillW));
          svgQueueFillEl.classList.toggle("is-warn", isWarn);
          svgQueueFillEl.classList.toggle("is-crit", isCrit);
        }
        if (svgQueueLabelEl) {
          svgQueueLabelEl.textContent = isBursting ? `${scaleCount.toLocaleString()} pkts` : (queueDepthEl ? queueDepthEl.textContent : "0 pkts");
        }
        if (svgWorkerStateEl && serverStateEl) {
          svgWorkerStateEl.textContent = serverStateEl.textContent;
        }

        // Cost Breakdown Bar (total width = 772, starting x = 34)
        const BAR_X = 34;
        const BAR_W = 772;
        const reallocWeight = Math.max(0.05, reallocs * 0.015 + bytesCopied / 8e6);
        const syscallWeight = Math.max(0.08, (isBursting ? scaleCount : osSyscalls) * 0.0004);
        const mtuFactor = mtuBytes === 64 ? 3.2 : (mtuBytes === 9000 ? 0.55 : 1.0);
        const mtuWeight = Math.max(0.08, (isBursting ? scaleCount : Math.max(10, nicOps)) * 0.00025 * mtuFactor);
        const total = reallocWeight + syscallWeight + mtuWeight;

        const wRealloc = Math.round((reallocWeight / total) * BAR_W);
        const wSyscall = Math.round((syscallWeight / total) * BAR_W);
        const wMtu = Math.max(0, BAR_W - wRealloc - wSyscall);

        if (svgCostReallocEl) {
          svgCostReallocEl.setAttribute("x", String(BAR_X));
          svgCostReallocEl.setAttribute("width", String(wRealloc));
          svgCostReallocEl.classList.toggle("is-dominant", isBursting && wRealloc >= wSyscall && wRealloc >= wMtu);
        }
        if (svgCostSyscallEl) {
          svgCostSyscallEl.setAttribute("x", String(BAR_X + wRealloc));
          svgCostSyscallEl.setAttribute("width", String(wSyscall));
          svgCostSyscallEl.classList.toggle("is-dominant", isBursting && wSyscall > wRealloc && wSyscall >= wMtu);
        }
        if (svgCostMtuEl) {
          svgCostMtuEl.setAttribute("x", String(BAR_X + wRealloc + wSyscall));
          svgCostMtuEl.setAttribute("width", String(wMtu));
          svgCostMtuEl.classList.toggle("is-dominant", isBursting && wMtu > wRealloc && wMtu > wSyscall);
        }

        const pRealloc = Math.round((wRealloc / BAR_W) * 100);
        const pSyscall = Math.round((wSyscall / BAR_W) * 100);
        const pMtu = Math.max(0, 100 - pRealloc - pSyscall);
        if (svgLegendReallocEl) svgLegendReallocEl.textContent = `Realloc / Copy (${pRealloc}%)`;
        if (svgLegendSyscallEl) svgLegendSyscallEl.textContent = `Syscalls (${pSyscall}%)`;
        if (svgLegendMtuEl) svgLegendMtuEl.textContent = `Wire / MTU (${pMtu}%)`;
      }

      function renderByteMap() {
        // 8 rows x 16 cols = 128 cells (0x00 .. 0x7f)
        const TOTAL_CELLS = 128;

        // Tab 1 (Types & Bytes): compact 1 row x 16 cols (16 B) preview for 1 sample value (42) at 0x00
        if (activeTab === "types") {
          const elemBytes = elemBits / 8;
          byteUnitEl.textContent = "1 cell = 1 B";
          byteRangeEl.textContent = `Byte offsets 0x00–0x0f (16 B shown) · uint${elemBits}_t uses ${elemBytes} B`;

          let html = `<div class="cpp-byte-row"><span class="cpp-byte-addr">0x00</span>`;
          for (let c = 0; c < 16; c++) {
            const addrHex = `0x${c.toString(16).padStart(2, "0")}`;
            let cls = "cpp-byte-cell";
            let role = "Unused";
            if (c < elemBytes) {
              cls += " is-used";
              role = `uint${elemBits}_t = 42 (byte ${c + 1} of ${elemBytes})`;
            }
            html += `<span class="${cls}" title="${addrHex} • ${role}"></span>`;
          }
          html += `</div>`;
          byteRowsEl.innerHTML = html;
          return;
        }

        // Other tabs: dynamically scaled to fit current scale/capacity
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

      function setCppTab(tabId) {
        activeTab = tabId;
        document.querySelectorAll("#cppAppSection [data-cpp-tab]").forEach((btn) => {
          const isMatch = btn.dataset.cppTab === tabId;
          btn.classList.toggle("is-active", isMatch);
          btn.setAttribute("aria-selected", String(isMatch));
        });
        document.querySelectorAll("#cppAppSection [data-cpp-panel]").forEach((panel) => {
          panel.classList.toggle("is-active", panel.dataset.cppPanel === tabId);
        });

        // Reparent shared controls between Tab 2 (unique_ptr) and Tab 3 (vector) with zero duplicate IDs
        if (tabId === "stack-heap") {
          activeStl = "unique_ptr";
          if (opsEl && opsSlotStackHeapEl && opsEl.parentElement !== opsSlotStackHeapEl) {
            opsSlotStackHeapEl.appendChild(opsEl);
          }
          if (heapBoxEl && heapSlotStackHeapEl && heapBoxEl.parentElement !== heapSlotStackHeapEl) {
            heapSlotStackHeapEl.appendChild(heapBoxEl);
          }
          if (refNoteEl && noteSlotStackHeapEl && refNoteEl.parentElement !== noteSlotStackHeapEl) {
            noteSlotStackHeapEl.appendChild(refNoteEl);
          }
        } else if (tabId === "growth") {
          activeStl = "vector";
          if (opsEl && opsSlotGrowthEl && opsEl.parentElement !== opsSlotGrowthEl) {
            opsSlotGrowthEl.appendChild(opsEl);
          }
          if (heapBoxEl && heapSlotGrowthEl && heapBoxEl.parentElement !== heapSlotGrowthEl) {
            heapSlotGrowthEl.appendChild(heapBoxEl);
          }
          if (refNoteEl && noteSlotGrowthEl && refNoteEl.parentElement !== noteSlotGrowthEl) {
            noteSlotGrowthEl.appendChild(refNoteEl);
          }
        }
        renderCppUI();
      }

      const TYPE_DETAILS = {
        8: {
          max: "255",
          ptrSize: "BYTE PTR",
          unit: "byte",
          offset: "[rbp-1]",
          offsetDesc: "rbp - 1",
          alignNote: "A 1-byte value has 1-byte alignment, so it can start at any byte address—here <code>[rbp-1]</code>."
        },
        16: {
          max: "65,535",
          ptrSize: "WORD PTR",
          unit: "word",
          offset: "[rbp-2]",
          offsetDesc: "rbp - 2",
          alignNote: "A 2-byte value is aligned to a 2-byte boundary (an even address) so the CPU can read it cleanly in one access—here <code>[rbp-2]</code>."
        },
        32: {
          max: "4,294,967,295",
          ptrSize: "DWORD PTR",
          unit: "doubleword",
          offset: "[rbp-4]",
          offsetDesc: "rbp - 4",
          alignNote: "A 4-byte value is aligned to a 4-byte boundary so its starting address is a multiple of 4—here <code>[rbp-4]</code>."
        },
        64: {
          max: "18,446,744,073,709,551,615",
          ptrSize: "QWORD PTR",
          unit: "quadword",
          offset: "[rbp-8]",
          offsetDesc: "rbp - 8",
          alignNote: "An 8-byte value is aligned to an 8-byte boundary so its starting address is a multiple of 8—here <code>[rbp-8]</code>."
        }
      };

      function updateTypesSnippets() {
        const info = TYPE_DETAILS[elemBits] || TYPE_DETAILS[8];
        const elemBytes = elemBits / 8;
        const byteLabel = elemBytes === 1 ? "byte" : "bytes";
        if (typesCodeEl) {
          typesCodeEl.textContent =
            `uint${elemBits}_t val = 42; // ${elemBytes} ${byteLabel} (range: 0 to ${info.max})\n` +
            `static_assert(sizeof(val) == ${elemBytes});`;
        }
        if (typesAsmEl) {
          typesAsmEl.textContent =
            `mov ${info.ptrSize} ${info.offset}, 42   # write ${elemBytes} ${byteLabel} (${info.ptrSize}) at ${info.offsetDesc}`;
        }
        if (typesAsmWidthEl) {
          typesAsmWidthEl.innerHTML =
            `<strong>Instruction width:</strong> For <code>uint${elemBits}_t</code>, the operand size <code>${info.ptrSize}</code> tells the CPU to write ${elemBytes} ${byteLabel} (${elemBits} bits, called a <em>${info.unit}</em>).`;
        }
        if (typesAsmAlignEl) {
          typesAsmAlignEl.innerHTML = `<strong>Memory alignment:</strong> ${info.alignNote}`;
        }
      }

      function renderCppUI(noteOverride) {
        const doc = STL_DOCS[activeStl];
        const elemBytes = elemBits / 8;

        document.querySelectorAll("#cppAppSection .cpp-width-btn").forEach((el) => {
          el.classList.toggle("is-active", Number(el.dataset.bits) === elemBits);
        });
        document.querySelectorAll("#cppAppSection .cpp-scale-btn:not(.cpp-mtu-btn):not(.cpp-width-btn)").forEach((el) => {
          el.classList.toggle("is-active", Number(el.dataset.scale) === scaleCount);
        });
        document.querySelectorAll("#cppAppSection .cpp-mtu-btn").forEach((el) => {
          el.classList.toggle("is-active", Number(el.dataset.mtu) === mtuBytes);
        });

        if (opsEl) {
          opsEl.innerHTML = doc.ops.map((op) =>
            `<button type="button" class="cpp-op-btn" data-op="${op.id}">${op.label}</button>`
          ).join("");

          opsEl.querySelectorAll(".cpp-op-btn").forEach((btn) => {
            btn.addEventListener("click", () => runOp(btn.dataset.op));
          });
        }

        if (refNoteEl) refNoteEl.innerHTML = noteOverride || doc.note;
        const addrHex = `0x${heapAddr.toString(16)}`;
        if (stackPtrEl) stackPtrEl.textContent = bufCap > 0 ? addrHex : "nullptr";
        const elemCount = Math.floor(bufSize / elemBytes);
        if (stackSizeEl) stackSizeEl.textContent = `${fmtBytes(bufSize)} / ${fmtBytes(bufCap)}`;
        if (stackElemsEl) stackElemsEl.textContent = `${elemCount.toLocaleString()} × uint${elemBits}_t (${elemBytes}B)`;
        if (uniquePtrEl) uniquePtrEl.textContent = uniqueAddr ? `0x${uniqueAddr.toString(16)}` : "nullptr";
        if (heapAddrEl) heapAddrEl.textContent = bufCap > 0 ? addrHex : "unallocated";
        if (heapStateEl) heapStateEl.textContent = bufCap > 0 ? `${Math.round((bufSize / bufCap) * 100)}% used` : "empty";
        if (capBarEl) capBarEl.style.width = bufCap > 0 ? `${Math.min(100, (bufSize / bufCap) * 100)}%` : "0%";

        const pages = Math.ceil(bufCap / 4096);
        const latencyMs = (reallocs * 0.015 + bytesCopied / 8e6 + osSyscalls * 0.0004).toFixed(2);
        if (reallocsEl) reallocsEl.textContent = String(reallocs);
        if (pagesEl) pagesEl.textContent = String(pages);
        if (copiedEl) copiedEl.textContent = fmtBytes(bytesCopied);
        if (latencyEl) latencyEl.textContent = `${latencyMs} ms`;
        if (nicSpecEl) nicSpecEl.textContent = `${mtuBytes}B • 2048 desc`;
        if (osSpecEl) osSpecEl.textContent = `4096B • ${mtuBytes > 4096 ? Math.ceil(mtuBytes / 4096) + " pg/pkt" : "256B hdr"}`;
        if (nicOpsEl) nicOpsEl.textContent = nicOps.toLocaleString();
        if (osSyscallsEl) osSyscallsEl.textContent = osSyscalls.toLocaleString();
        if (sumTypeEl) sumTypeEl.textContent = `uint${elemBits}_t (${elemBytes}B)`;
        if (sumReallocsEl) sumReallocsEl.textContent = String(reallocs);
        if (sumSyscallsEl) sumSyscallsEl.textContent = osSyscalls.toLocaleString();
        if (sumMtuEl) sumMtuEl.textContent = `${mtuBytes}B`;

        if (byteRowsEl && byteUnitEl && byteRangeEl) renderByteMap();
        updateTypesSnippets();
        updateKernelSvg();
        updateBurstSvg();
        updateLesson(pages);
      }

      function gt(key, label) {
        return `<button type="button" class="glossary-term" data-term="${key}">${label}</button>`;
      }

      function updateLesson(pages) {
        if (!lessonBadgeEl || !lessonTextEl) return;
        const scaleLabel = scaleCount.toLocaleString();
        const neededBytes = fmtBytes(scaleCount * mtuBytes);
        const reserved = bufCap >= scaleCount * mtuBytes;
        const mtuLabel = mtuBytes === 9000 ? "9000B Jumbo" : `${mtuBytes}B`;

        if (lastAction === "init") {
          if (activeTab === "types") {
            lessonBadgeEl.textContent = `Step 1 • uint${elemBits}_t (${elemBits / 8}B)`;
            lessonTextEl.innerHTML = `<strong>Fixed-Width Integers:</strong> Switching from <code>uint8_t</code> to <code>uint64_t</code> multiplies every element by <strong>8×</strong>. A single value's byte width sets how fast buffers fill up.`;
            return;
          }
          if (activeTab === "stack-heap") {
            lessonBadgeEl.textContent = "Step 2 • Stack vs. Heap";
            lessonTextEl.innerHTML = `<strong>${gt("raii", "RAII")} Ownership:</strong> The Stack holds small fixed handles (<code>unique_ptr</code> = 8B); the Heap holds payload bytes. Moving the handle transfers 8 bytes—zero ${gt("memcpy", "memcpy")}.`;
            return;
          }
          if (activeTab === "growth") {
            lessonBadgeEl.textContent = `Step 3 • vector Growth`;
            lessonTextEl.innerHTML = `<strong>Contiguous Buffers:</strong> When <code>std::vector</code> runs out of capacity, it allocates a 2× Heap block, ${gt("memcpy", "copies")} old bytes, and asks the OS for ${gt("os_page", "4KB pages")}. Try <code>reserve()</code> first.`;
            return;
          }
          if (activeTab === "kernel") {
            lessonBadgeEl.textContent = `Step 4 • ${mtuLabel} Boundary`;
            lessonTextEl.innerHTML = `<strong>Kernel → User Copy:</strong> Click any highlighted term above to inspect ${gt("nic_mtu", "NIC MTU")}, ${gt("rx_ring", "RX Ring")}, ${gt("sk_buff", "sk_buff")}, or ${gt("os_syscall", "OS Syscalls")}. Larger MTUs mean fewer boundary crossings per MB.`;
            return;
          }
          if (activeTab === "burst") {
            lessonBadgeEl.textContent = `Step 5 • ${scaleLabel} × ${mtuLabel}`;
            lessonTextEl.innerHTML = `<strong>Ready for Burst:</strong> Click <code>Run Scale Burst</code> to combine your chosen type (<code>uint${elemBits}_t</code>), heap reservation, ${gt("os_syscall", "syscalls")}, and ${gt("nic_mtu", "MTU")} at <code>${scaleLabel}</code> packets.`;
            return;
          }
        }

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
          } else {
            stepDescEl.textContent = `NIC (${mtuBytes}B) -> OS sk_buff -> Heap (${fmtBytes(bufSize + addBytes)})`;
          }
          bufSize += addBytes;
        } else if (opId === "reserve") {
          const needed = scaleCount * mtuBytes;
          if (needed > bufCap) {
            bytesCopied += bufSize;
            bufCap = needed;
            heapAddr += 0x2000;
            reallocs += 1;
            osSyscalls += 1;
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
        } else if (opId === "shrink") {
          if (bufCap > bufSize) {
            bytesCopied += bufSize;
            bufCap = bufSize;
            if (bufCap > 0) heapAddr += 0x1000;
            reallocs += 1;
            osSyscalls += 1;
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
        } else if (opId === "clear") {
          bufSize = 0;
          stepDescEl.textContent = "buf.clear(): size=0, capacity kept in Heap (zero OS syscalls)";
        } else if (opId === "make") {
          uniqueAddr = (uniqueAddr || 0x55c000) + 0x40;
          stepDescEl.textContent = `std::make_unique<Packet>(${mtuBytes}B) -> 0x${uniqueAddr.toString(16)}`;
        } else if (opId === "get") {
          if (!uniqueAddr) uniqueAddr = 0x55c040;
          osSyscalls += 1;
          stepDescEl.textContent = `pkt.get() -> borrowed 0x${uniqueAddr.toString(16)} for OS send() without moving ownership`;
        } else if (opId === "swap") {
          uniqueAddr = uniqueAddr ? (uniqueAddr ^ 0x80) : 0x55c0c0;
          stepDescEl.textContent = `pkt.swap(other) -> O(1) 8B Stack pointer swap to 0x${uniqueAddr.toString(16)}`;
        } else if (opId === "release") {
          const oldAddr = uniqueAddr ? `0x${uniqueAddr.toString(16)}` : "0x55c040";
          uniqueAddr = null;
          stepDescEl.textContent = `pkt.release() -> yielded raw ${oldAddr} (Stack=nullptr, Heap still live)`;
        } else if (opId === "move") {
          if (!uniqueAddr) uniqueAddr = 0x55c040;
          nicOps += 1;
          osSyscalls += 1;
          stepDescEl.textContent = `std::move(pkt): zero-copy 8B pointer -> OS socket send(${mtuBytes}B)`;
          uniqueAddr = null;
        } else if (opId === "reset") {
          uniqueAddr = null;
          stepDescEl.textContent = "pkt.reset(): Heap Packet freed back to OS allocator";
        }
        renderCppUI();
      }

      function runScaleBurst() {
        lastAction = "burst";
        isBursting = true;
        const needed = scaleCount * mtuBytes;
        const wasReserved = bufCap >= needed;
        nicOps += scaleCount;
        osSyscalls += scaleCount;
        if (wasReserved) {
          bufSize = needed;
          stepDescEl.textContent = `Scale ${scaleCount.toLocaleString()} × ${mtuBytes}B (Reserved): 0 extra reallocs!`;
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
        }
        if (queueDepthEl) queueDepthEl.textContent = `${scaleCount.toLocaleString()} pkts`;
        if (serverStateEl) {
          serverStateEl.textContent = wasReserved ? "epoll_wait :8080 (Optimal)" : (reallocs > 4 ? "Backpressure (Reallocs)" : "Burst complete :8080");
        }
        renderCppUI();
      }

      document.querySelectorAll("#cppAppSection [data-cpp-tab]").forEach((tab) => {
        tab.addEventListener("click", () => {
          setCppTab(tab.dataset.cppTab);
        });
      });

      document.querySelectorAll("#cppAppSection [data-cpp-prev]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setCppTab(btn.dataset.cppPrev);
        });
      });

      document.querySelectorAll("#cppAppSection [data-cpp-next]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setCppTab(btn.dataset.cppNext);
        });
      });

      document.querySelectorAll("#cppAppSection .cpp-width-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          elemBits = Number(btn.dataset.bits);
          renderCppUI();
        });
      });

      document.querySelectorAll("#cppAppSection .cpp-scale-btn:not(.cpp-mtu-btn):not(.cpp-width-btn)").forEach((btn) => {
        btn.addEventListener("click", () => {
          scaleCount = Number(btn.dataset.scale);
          renderCppUI();
        });
      });

      document.querySelectorAll("#cppAppSection .cpp-mtu-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          mtuBytes = Number(btn.dataset.mtu);
          renderCppUI();
        });
      });

      if (runScaleBtn) runScaleBtn.addEventListener("click", runScaleBurst);

      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          lastAction = "init";
          isBursting = false;
          bufSize = 0;
          bufCap = 0;
          heapAddr = 0x55a000;
          uniqueAddr = null;
          reallocs = 0;
          bytesCopied = 0;
          nicOps = 0;
          osSyscalls = 0;
          if (queueDepthEl) queueDepthEl.textContent = "0 pkts";
          if (serverStateEl) serverStateEl.textContent = "Listening :8080";
          if (stepDescEl) stepDescEl.textContent = "std::vector<uint8_t> + std::unique_ptr<Packet>";
          renderCppUI();
        });
      }

      onResizeCppHook = null;
      renderCppUI();
    })();

