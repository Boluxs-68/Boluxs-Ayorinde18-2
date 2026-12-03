import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import * as d3 from "d3";
import { RefreshCw, ArrowUpDown, Activity, ShieldCheck, Layers } from "lucide-react";

export interface NetworkMevIntervalPoint {
  slot: number;
  label: string;
  bribeEfficiencyRatio: number;
  bundleSuccessRatePct: number;
}

export interface NetworkMevTelemetryItem {
  chain: string;
  shortName: string;
  layer: "L1" | "L2" | "ZK" | "Non-EVM";
  primaryRelay: string;
  relayCount: number;
  unitLoanUSD: number;
  bribeEfficiencyRatio: number;
  bribeShareOfGrossPct: number;
  avgBribeUSD: number;
  avgNetProfitUSD: number;
  bundleSuccessRatePct: number;
  bundlesSubmitted24h: number;
  bundlesLanded24h: number;
  zeroGasRevertsSaved24h: number;
  avgLatencyMs: number;
  mevShareRebatePct: number;
  recentIntervals: NetworkMevIntervalPoint[];
}

export interface MevNetworkTelemetryResponse {
  updatedAt: string;
  activePrivateRelaysCount: number;
  monitoredNetworksCount: number;
  summary: {
    avgBribeEfficiencyRatio: number;
    avgBundleSuccessRatePct: number;
    totalBundlesSubmitted24h: number;
    totalBundlesLanded24h: number;
    totalRevertsSaved24h: number;
    avgLatencyMs: number;
    frontRunBotsBlocked: number;
    topEfficiencyChain: string;
    topSuccessChain: string;
  };
  networks: NetworkMevTelemetryItem[];
}

type ChartMode = "dual" | "scatter" | "breakdown";
type LayerFilter = "all" | "l1" | "l2";
type SortBy = "success" | "efficiency" | "latency";

interface TooltipState {
  x: number;
  y: number;
  item: NetworkMevTelemetryItem;
}

export const AdminMevD3Telemetry: React.FC = () => {
  const [data, setData] = useState<MevNetworkTelemetryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<ChartMode>("dual");
  const [layerFilter, setLayerFilter] = useState<LayerFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("efficiency");
  const [autoPoll, setAutoPoll] = useState<boolean>(true);
  const [selectedChain, setSelectedChain] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const chartWrapperRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const sparkSvgRef = useRef<SVGSVGElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(880);

  const isMountedRef = useRef<boolean>(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const fetchTelemetry = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    try {
      const res = await fetch("/api/mainnet/mev-network-telemetry", {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Telemetry endpoint returned ${res.status}`);
      }
      const json: MevNetworkTelemetryResponse = await res.json();
      if (!isMountedRef.current) return;
      setData(json);
      setError(null);
      setSelectedChain((prev) => prev || json.networks[0]?.chain || null);
    } catch (err: any) {
      if (err?.name === "AbortError" || !isMountedRef.current) return;
      setError(err?.message || "Failed to load MEV network telemetry");
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchTelemetry(false);
  }, [fetchTelemetry]);

  useEffect(() => {
    if (!autoPoll) return;
    const timer = setInterval(() => {
      fetchTelemetry(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [autoPoll, fetchTelemetry]);

  useEffect(() => {
    const el = chartWrapperRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(320, Math.floor(el.getBoundingClientRect().width));
      setContainerWidth(next);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const filteredNetworks = useMemo(() => {
    if (!data?.networks) return [];
    let list = [...data.networks];
    if (layerFilter === "l1") {
      list = list.filter((n) => n.layer === "L1" || n.layer === "Non-EVM");
    } else if (layerFilter === "l2") {
      list = list.filter((n) => n.layer === "L2" || n.layer === "ZK");
    }

    if (sortBy === "success") {
      list.sort((a, b) => b.bundleSuccessRatePct - a.bundleSuccessRatePct);
    } else if (sortBy === "efficiency") {
      list.sort((a, b) => b.bribeEfficiencyRatio - a.bribeEfficiencyRatio);
    } else {
      list.sort((a, b) => a.avgLatencyMs - b.avgLatencyMs);
    }
    return list;
  }, [data, layerFilter, sortBy]);

  const activeNetwork = useMemo(() => {
    if (!filteredNetworks.length) return null;
    return filteredNetworks.find((n) => n.chain === selectedChain) || filteredNetworks[0];
  }, [filteredNetworks, selectedChain]);

  // Main D3 SVG Renderer
  useEffect(() => {
    const svgNode = svgRef.current;
    if (!svgNode || !filteredNetworks.length) return;

    const svg = d3.select<SVGSVGElement, unknown>(svgNode);
    svg.selectAll("*").remove();

    const width = containerWidth;
    const height = chartMode === "scatter" ? 360 : Math.max(320, filteredNetworks.length * 36 + 56);
    svg.attr("viewBox", `0 0 ${width} ${height}`).attr("width", width).attr("height", height);

    const handlePointerTooltip = (event: MouseEvent, item: NetworkMevTelemetryItem) => {
      const rect = chartWrapperRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = Math.min(rect.width - 260, Math.max(12, event.clientX - rect.left + 14));
      const y = Math.min(height - 150, Math.max(12, event.clientY - rect.top - 24));
      setTooltip({ x, y, item });
    };

    if (chartMode === "dual") {
      const isCompact = width < 640;
      const margin = {
        top: 34,
        right: isCompact ? 18 : 24,
        bottom: 28,
        left: isCompact ? 64 : 112,
      };
      const innerW = Math.max(180, width - margin.left - margin.right);
      const innerH = height - margin.top - margin.bottom;
      const gap = isCompact ? 20 : 34;
      const panelW = (innerW - gap) / 2;

      const root = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

      const yScale = d3
        .scaleBand<string>()
        .domain(filteredNetworks.map((d) => d.chain))
        .range([0, innerH])
        .padding(0.28);

      const maxEffVal = d3.max<NetworkMevTelemetryItem, number>(
        filteredNetworks,
        (d) => d.bribeEfficiencyRatio
      );
      const maxEff = Math.max(45, maxEffVal ?? 45);
      const minSuccessRaw = d3.min<NetworkMevTelemetryItem, number>(
        filteredNetworks,
        (d) => d.bundleSuccessRatePct
      );
      const minSuccess = Math.min(85, Math.floor(((minSuccessRaw ?? 85) - 2) / 5) * 5);
      const xEff = d3.scaleLinear().domain([0, Math.ceil(maxEff / 5) * 5]).range([0, panelW]);
      const xSuccess = d3.scaleLinear().domain([minSuccess, 100]).range([0, panelW]);

      // Panel Titles
      root
        .append("text")
        .attr("x", 0)
        .attr("y", -14)
        .attr("fill", "#94a3b8")
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .attr("letter-spacing", "0.04em")
        .text("MEV BRIBE EFFICIENCY (NET PROFIT / $1 BRIBE)");

      root
        .append("text")
        .attr("x", panelW + gap)
        .attr("y", -14)
        .attr("fill", "#94a3b8")
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .attr("letter-spacing", "0.04em")
        .text("BUNDLE SUCCESS RATE (% LANDED)");

      // Left Panel Grid & Axis (Bribe Efficiency)
      const leftPanel = root.append("g");
      leftPanel
        .append("g")
        .attr("transform", `translate(0,${innerH})`)
        .call(d3.axisBottom(xEff).ticks(4).tickFormat((v) => `${Number(v)}x`))
        .call((g) => g.select(".domain").attr("stroke", "rgba(255,255,255,0.12)"))
        .call((g) => g.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)"))
        .call((g) =>
          g
            .selectAll(".tick text")
            .attr("fill", "#64748b")
            .attr("font-size", "10px")
            .style("font-family", "ui-monospace, SFMono-Regular, monospace")
        );

      xEff.ticks(4).forEach((tickVal) => {
        leftPanel
          .append("line")
          .attr("x1", xEff(tickVal))
          .attr("x2", xEff(tickVal))
          .attr("y1", 0)
          .attr("y2", innerH)
          .attr("stroke", "rgba(255,255,255,0.05)");
      });

      // Right Panel Grid & Axis (Bundle Success Rate)
      const rightPanel = root.append("g").attr("transform", `translate(${panelW + gap},0)`);
      rightPanel
        .append("g")
        .attr("transform", `translate(0,${innerH})`)
        .call(d3.axisBottom(xSuccess).ticks(4).tickFormat((v) => `${Number(v)}%`))
        .call((g) => g.select(".domain").attr("stroke", "rgba(255,255,255,0.12)"))
        .call((g) => g.selectAll(".tick line").attr("stroke", "rgba(255,255,255,0.08)"))
        .call((g) =>
          g
            .selectAll(".tick text")
            .attr("fill", "#64748b")
            .attr("font-size", "10px")
            .style("font-family", "ui-monospace, SFMono-Regular, monospace")
        );

      xSuccess.ticks(4).forEach((tickVal) => {
        rightPanel
          .append("line")
          .attr("x1", xSuccess(tickVal))
          .attr("x2", xSuccess(tickVal))
          .attr("y1", 0)
          .attr("y2", innerH)
          .attr("stroke", "rgba(255,255,255,0.05)");
      });

      // 95% SLA reference line on right panel
      const slaX = xSuccess(95);
      rightPanel
        .append("line")
        .attr("x1", slaX)
        .attr("x2", slaX)
        .attr("y1", 0)
        .attr("y2", innerH)
        .attr("stroke", "#d97706")
        .attr("stroke-width", 1)
        .attr("stroke-dasharray", "3,3")
        .attr("opacity", 0.75);

      rightPanel
        .append("text")
        .attr("x", slaX + 4)
        .attr("y", 9)
        .attr("fill", "#fbbf24")
        .attr("font-size", "9px")
        .style("font-family", "ui-monospace, SFMono-Regular, monospace")
        .text("95% SLA");

      // Shared Y Axis Labels
      root
        .append("g")
        .call(
          d3
            .axisLeft(yScale)
            .tickSize(0)
            .tickFormat((name) => {
              if (!isCompact) return name;
              return filteredNetworks.find((n) => n.chain === name)?.shortName || name;
            })
        )
        .call((g) => g.select(".domain").remove())
        .call((g) =>
          g
            .selectAll(".tick text")
            .attr("fill", (name) => (name === activeNetwork?.chain ? "#ffffff" : "#cbd5e1"))
            .attr("font-weight", (name) => (name === activeNetwork?.chain ? "700" : "500"))
            .attr("font-size", "11px")
            .attr("dx", "-6")
        );

      // Interactive Row Containers
      const rows = root
        .selectAll<SVGGElement, NetworkMevTelemetryItem>(".mev-row")
        .data<NetworkMevTelemetryItem>(filteredNetworks, (d) => d.chain)
        .enter()
        .append("g")
        .attr("class", "mev-row")
        .style("cursor", "pointer")
        .on("mouseenter", function (event: MouseEvent, d: NetworkMevTelemetryItem) {
          d3.select(this).select(".row-bg").attr("fill", "rgba(255,255,255,0.04)");
          handlePointerTooltip(event, d);
        })
        .on("mousemove", function (event: MouseEvent, d: NetworkMevTelemetryItem) {
          handlePointerTooltip(event, d);
        })
        .on("mouseleave", function (_event: MouseEvent, d: NetworkMevTelemetryItem) {
          d3.select(this)
            .select(".row-bg")
            .attr("fill", d.chain === activeNetwork?.chain ? "rgba(34,211,238,0.06)" : "transparent");
          setTooltip(null);
        })
        .on("click", (_event: MouseEvent, d: NetworkMevTelemetryItem) => {
          setSelectedChain(d.chain);
        });

      rows
        .append("rect")
        .attr("class", "row-bg")
        .attr("x", -6)
        .attr("y", (d) => (yScale(d.chain) ?? 0) - 3)
        .attr("width", innerW + 12)
        .attr("height", yScale.bandwidth() + 6)
        .attr("rx", 4)
        .attr("fill", (d) => (d.chain === activeNetwork?.chain ? "rgba(34,211,238,0.06)" : "transparent"));

      // Left background tracks
      rows
        .append("rect")
        .attr("x", 0)
        .attr("y", (d) => yScale(d.chain) ?? 0)
        .attr("width", panelW)
        .attr("height", yScale.bandwidth())
        .attr("rx", 3)
        .attr("fill", "rgba(255,255,255,0.04)");

      // Left Bribe Efficiency Bars
      rows
        .append("rect")
        .attr("x", 0)
        .attr("y", (d) => yScale(d.chain) ?? 0)
        .attr("width", (d) => Math.max(4, xEff(d.bribeEfficiencyRatio)))
        .attr("height", yScale.bandwidth())
        .attr("rx", 3)
        .attr("fill", (d) => (d.bribeEfficiencyRatio >= 30 ? "#22d3ee" : d.bribeEfficiencyRatio >= 20 ? "#38bdf8" : "#64748b"));

      rows
        .append("text")
        .attr("x", (d) => Math.min(panelW - 44, xEff(d.bribeEfficiencyRatio) + 6))
        .attr("y", (d) => (yScale(d.chain) ?? 0) + yScale.bandwidth() / 2 + 3.5)
        .attr("fill", "#e2e8f0")
        .attr("font-size", "10px")
        .attr("font-weight", "600")
        .style("font-family", "ui-monospace, SFMono-Regular, monospace")
        .text((d) => `${d.bribeEfficiencyRatio.toFixed(1)}x`);

      // Right background tracks
      rows
        .append("rect")
        .attr("x", panelW + gap)
        .attr("y", (d) => yScale(d.chain) ?? 0)
        .attr("width", panelW)
        .attr("height", yScale.bandwidth())
        .attr("rx", 3)
        .attr("fill", "rgba(255,255,255,0.04)");

      // Right Bundle Success Bars
      rows
        .append("rect")
        .attr("x", panelW + gap)
        .attr("y", (d) => yScale(d.chain) ?? 0)
        .attr("width", (d) => Math.max(4, xSuccess(d.bundleSuccessRatePct)))
        .attr("height", yScale.bandwidth())
        .attr("rx", 3)
        .attr("fill", (d) =>
          d.bundleSuccessRatePct >= 96 ? "#16a34a" : d.bundleSuccessRatePct >= 94 ? "#10b981" : "#d97706"
        );

      rows
        .append("text")
        .attr("x", (d) => panelW + gap + Math.min(panelW - 46, xSuccess(d.bundleSuccessRatePct) + 6))
        .attr("y", (d) => (yScale(d.chain) ?? 0) + yScale.bandwidth() / 2 + 3.5)
        .attr("fill", "#e2e8f0")
        .attr("font-size", "10px")
        .attr("font-weight", "600")
        .style("font-family", "ui-monospace, SFMono-Regular, monospace")
        .text((d) => `${d.bundleSuccessRatePct.toFixed(1)}%`);
    } else if (chartMode === "scatter") {
      const margin = { top: 28, right: 32, bottom: 44, left: 56 };
      const innerW = Math.max(200, width - margin.left - margin.right);
      const innerH = height - margin.top - margin.bottom;

      const root = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

      const maxShareVal = d3.max<NetworkMevTelemetryItem, number>(
        filteredNetworks,
        (d) => d.bribeShareOfGrossPct
      );
      const minSuccessScatterRaw = d3.min<NetworkMevTelemetryItem, number>(
        filteredNetworks,
        (d) => d.bundleSuccessRatePct
      );
      const minSuccessScatter = Math.min(90, Math.floor(((minSuccessScatterRaw ?? 90) - 2) / 5) * 5);
      const maxShare = Math.max(8, Math.ceil((maxShareVal ?? 7) + 1));
      const xScale = d3.scaleLinear().domain([0, maxShare]).range([0, innerW]);
      const yScale = d3.scaleLinear().domain([minSuccessScatter, 100]).range([innerH, 0]);

      const minLanded = d3.min<NetworkMevTelemetryItem, number>(filteredNetworks, (d) => d.bundlesLanded24h) ?? 2000;
      const maxLanded = d3.max<NetworkMevTelemetryItem, number>(filteredNetworks, (d) => d.bundlesLanded24h) ?? 8000;
      const rScale = d3.scaleSqrt().domain([minLanded, maxLanded]).range([8, 22]);

      // Grid lines
      xScale.ticks(6).forEach((t) => {
        root
          .append("line")
          .attr("x1", xScale(t))
          .attr("x2", xScale(t))
          .attr("y1", 0)
          .attr("y2", innerH)
          .attr("stroke", "rgba(255,255,255,0.05)");
      });
      yScale.ticks(5).forEach((t) => {
        root
          .append("line")
          .attr("x1", 0)
          .attr("x2", innerW)
          .attr("y1", yScale(t))
          .attr("y2", yScale(t))
          .attr("stroke", "rgba(255,255,255,0.05)");
      });

      // Optimal zone marker
      const optW = Math.max(0, xScale(3.5));
      const optH = Math.max(0, yScale(95));
      root
        .append("rect")
        .attr("x", 0)
        .attr("y", 0)
        .attr("width", optW)
        .attr("height", optH)
        .attr("fill", "rgba(22,163,74,0.06)")
        .attr("stroke", "rgba(22,163,74,0.25)")
        .attr("stroke-dasharray", "4,4");

      root
        .append("text")
        .attr("x", 8)
        .attr("y", 14)
        .attr("fill", "#4ade80")
        .attr("font-size", "10px")
        .attr("font-weight", "600")
        .text("HIGH EFFICIENCY · HIGH LANDING ZONE");

      // Axes
      root
        .append("g")
        .attr("transform", `translate(0,${innerH})`)
        .call(d3.axisBottom(xScale).ticks(6).tickFormat((v) => `${Number(v)}%`))
        .call((g) => g.select(".domain").attr("stroke", "rgba(255,255,255,0.16)"))
        .call((g) => g.selectAll(".tick text").attr("fill", "#94a3b8").attr("font-size", "10px"));

      root
        .append("g")
        .call(d3.axisLeft(yScale).ticks(5).tickFormat((v) => `${Number(v)}%`))
        .call((g) => g.select(".domain").attr("stroke", "rgba(255,255,255,0.16)"))
        .call((g) => g.selectAll(".tick text").attr("fill", "#94a3b8").attr("font-size", "10px"));

      root
        .append("text")
        .attr("x", innerW / 2)
        .attr("y", innerH + 34)
        .attr("text-anchor", "middle")
        .attr("fill", "#94a3b8")
        .attr("font-size", "11px")
        .text("Builder Bribe Share of Gross Profit (%) — Lower is more efficient");

      root
        .append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -innerH / 2)
        .attr("y", -42)
        .attr("text-anchor", "middle")
        .attr("fill", "#94a3b8")
        .attr("font-size", "11px")
        .text("Bundle Success Rate (%)");

      const nodes = root
        .selectAll<SVGGElement, NetworkMevTelemetryItem>(".scatter-node")
        .data<NetworkMevTelemetryItem>(filteredNetworks, (d) => d.chain)
        .enter()
        .append("g")
        .attr("class", "scatter-node")
        .attr("transform", (d) => `translate(${xScale(d.bribeShareOfGrossPct)},${yScale(d.bundleSuccessRatePct)})`)
        .style("cursor", "pointer")
        .on("mouseenter", function (event: MouseEvent, d: NetworkMevTelemetryItem) {
          d3.select(this).select("circle").attr("stroke", "#ffffff").attr("stroke-width", 2);
          handlePointerTooltip(event, d);
        })
        .on("mousemove", function (event: MouseEvent, d: NetworkMevTelemetryItem) {
          handlePointerTooltip(event, d);
        })
        .on("mouseleave", function (_event: MouseEvent, d: NetworkMevTelemetryItem) {
          d3.select(this)
            .select("circle")
            .attr("stroke", d.chain === activeNetwork?.chain ? "#ffffff" : "rgba(255,255,255,0.35)")
            .attr("stroke-width", d.chain === activeNetwork?.chain ? 2 : 1);
          setTooltip(null);
        })
        .on("click", (_event: MouseEvent, d: NetworkMevTelemetryItem) => setSelectedChain(d.chain));

      nodes
        .append("circle")
        .attr("r", (d) => rScale(d.bundlesLanded24h))
        .attr("fill", (d) =>
          d.layer === "L1"
            ? "rgba(56,189,248,0.45)"
            : d.layer === "Non-EVM"
            ? "rgba(22,163,74,0.48)"
            : d.layer === "ZK"
            ? "rgba(168,85,247,0.45)"
            : "rgba(34,211,238,0.45)"
        )
        .attr("stroke", (d) => (d.chain === activeNetwork?.chain ? "#ffffff" : "rgba(255,255,255,0.4)"))
        .attr("stroke-width", (d) => (d.chain === activeNetwork?.chain ? 2 : 1));

      nodes
        .append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "0.35em")
        .attr("fill", "#f8fafc")
        .attr("font-size", "9px")
        .attr("font-weight", "700")
        .style("font-family", "ui-monospace, SFMono-Regular, monospace")
        .text((d) => d.shortName);
    } else {
      // Breakdown mode: Net Profit Retained vs Builder Bribe Paid ($ per $30k unit trade)
      const isCompact = width < 640;
      const margin = {
        top: 30,
        right: 24,
        bottom: 28,
        left: isCompact ? 64 : 112,
      };
      const innerW = Math.max(180, width - margin.left - margin.right);
      const innerH = height - margin.top - margin.bottom;

      const root = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

      const yScale = d3
        .scaleBand<string>()
        .domain(filteredNetworks.map((d) => d.chain))
        .range([0, innerH])
        .padding(0.28);

      const maxDollarVal = d3.max<NetworkMevTelemetryItem, number>(
        filteredNetworks,
        (d) => d.avgNetProfitUSD + d.avgBribeUSD
      );
      const maxDollar = Math.max(560, Math.ceil((maxDollarVal ?? 560) / 50) * 50);
      const xScale = d3.scaleLinear().domain([0, maxDollar]).range([0, innerW]);

      root
        .append("text")
        .attr("x", 0)
        .attr("y", -12)
        .attr("fill", "#94a3b8")
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .text("UNIT TRADE ECONOMICS ($30,000 LOAN) — NET PROFIT RETAINED VS. BUILDER BRIBE PAID");

      xScale.ticks(6).forEach((tickVal) => {
        root
          .append("line")
          .attr("x1", xScale(tickVal))
          .attr("x2", xScale(tickVal))
          .attr("y1", 0)
          .attr("y2", innerH)
          .attr("stroke", "rgba(255,255,255,0.05)");
      });

      root
        .append("g")
        .attr("transform", `translate(0,${innerH})`)
        .call(d3.axisBottom(xScale).ticks(6).tickFormat((v) => `$${Number(v)}`))
        .call((g) => g.select(".domain").attr("stroke", "rgba(255,255,255,0.12)"))
        .call((g) => g.selectAll(".tick text").attr("fill", "#64748b").attr("font-size", "10px"));

      root
        .append("g")
        .call(
          d3
            .axisLeft(yScale)
            .tickSize(0)
            .tickFormat((name) => {
              if (!isCompact) return name;
              return filteredNetworks.find((n) => n.chain === name)?.shortName || name;
            })
        )
        .call((g) => g.select(".domain").remove())
        .call((g) => g.selectAll(".tick text").attr("fill", "#cbd5e1").attr("font-size", "11px").attr("dx", "-6"));

      const rows = root
        .selectAll<SVGGElement, NetworkMevTelemetryItem>(".breakdown-row")
        .data<NetworkMevTelemetryItem>(filteredNetworks, (d) => d.chain)
        .enter()
        .append("g")
        .attr("class", "breakdown-row")
        .style("cursor", "pointer")
        .on("mouseenter", (event: MouseEvent, d: NetworkMevTelemetryItem) => handlePointerTooltip(event, d))
        .on("mousemove", (event: MouseEvent, d: NetworkMevTelemetryItem) => handlePointerTooltip(event, d))
        .on("mouseleave", () => setTooltip(null))
        .on("click", (_event: MouseEvent, d: NetworkMevTelemetryItem) => setSelectedChain(d.chain));

      // Net Profit Retained Segment
      rows
        .append("rect")
        .attr("x", 0)
        .attr("y", (d) => yScale(d.chain) ?? 0)
        .attr("width", (d) => xScale(d.avgNetProfitUSD))
        .attr("height", yScale.bandwidth())
        .attr("rx", 2)
        .attr("fill", "#10b981");

      // Builder Bribe Segment
      rows
        .append("rect")
        .attr("x", (d) => xScale(d.avgNetProfitUSD) + 1.5)
        .attr("y", (d) => yScale(d.chain) ?? 0)
        .attr("width", (d) => Math.max(3, xScale(d.avgBribeUSD)))
        .attr("height", yScale.bandwidth())
        .attr("rx", 2)
        .attr("fill", "#d97706");

      rows
        .append("text")
        .attr("x", (d) => xScale(d.avgNetProfitUSD + d.avgBribeUSD) + 8)
        .attr("y", (d) => (yScale(d.chain) ?? 0) + yScale.bandwidth() / 2 + 3.5)
        .attr("fill", "#cbd5e1")
        .attr("font-size", "10px")
        .style("font-family", "ui-monospace, SFMono-Regular, monospace")
        .text((d) => `$${d.avgNetProfitUSD.toFixed(0)} net / $${d.avgBribeUSD.toFixed(2)} bribe`);
    }
  }, [filteredNetworks, chartMode, containerWidth, activeNetwork]);

  // Selected Network D3 Sparkline Renderer
  useEffect(() => {
    const svgNode = sparkSvgRef.current;
    if (!svgNode || !activeNetwork?.recentIntervals?.length) return;

    const intervals = activeNetwork.recentIntervals;
    const svg = d3.select<SVGSVGElement, unknown>(svgNode);
    svg.selectAll("*").remove();

    const width = 340;
    const height = 64;
    const margin = { top: 8, right: 8, bottom: 8, left: 8 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    svg.attr("viewBox", `0 0 ${width} ${height}`);
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    const x = d3.scaleLinear().domain([1, intervals.length]).range([0, innerW]);

    const effExtent = d3.extent<NetworkMevIntervalPoint, number>(
      intervals,
      (d) => d.bribeEfficiencyRatio
    );
    const minEff = effExtent[0] ?? 10;
    const maxEff = effExtent[1] ?? 40;
    const yEff = d3
      .scaleLinear()
      .domain([Math.max(0, minEff - 2), maxEff + 2])
      .range([innerH, 0]);

    const areaGen = d3
      .area<NetworkMevIntervalPoint>()
      .x((d) => x(d.slot))
      .y0(innerH)
      .y1((d) => yEff(d.bribeEfficiencyRatio))
      .curve(d3.curveMonotoneX);

    const lineGen = d3
      .line<NetworkMevIntervalPoint>()
      .x((d) => x(d.slot))
      .y((d) => yEff(d.bribeEfficiencyRatio))
      .curve(d3.curveMonotoneX);

    g.append("path")
      .datum(intervals)
      .attr("fill", "rgba(34,211,238,0.14)")
      .attr("d", areaGen);

    g.append("path")
      .datum(intervals)
      .attr("fill", "none")
      .attr("stroke", "#22d3ee")
      .attr("stroke-width", 1.75)
      .attr("d", lineGen);

    const lastPt = intervals[intervals.length - 1];
    g.append("circle")
      .attr("cx", x(lastPt.slot))
      .attr("cy", yEff(lastPt.bribeEfficiencyRatio))
      .attr("r", 3)
      .attr("fill", "#22d3ee");
  }, [activeNetwork]);

  return (
    <section
      id="admin-mev-d3-telemetry-section"
      className="rounded-2xl bg-[#070b14] border border-white/10 p-5 sm:p-6 space-y-5"
    >
      {/* Header & Primary Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2.5">
            <Activity className="w-4 h-4 text-cyan-400 shrink-0" />
            <h3 className="text-base font-bold text-white tracking-tight">
              MEV Bribe Efficiency &amp; Bundle Success Telemetry (D3.js)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 tabular-nums">
            Real-time builder bid ROI and private bundle landing telemetry across{" "}
            {data?.monitoredNetworksCount ?? 10} monitored networks
            {" · "}
            {data?.activePrivateRelaysCount ?? 6} private builder relays armed
            {data?.updatedAt
              ? ` · Updated ${new Date(data.updatedAt).toLocaleTimeString()}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chart View Segmented Buttons */}
          <div className="inline-flex rounded-lg bg-white/[0.04] border border-white/10 p-0.5">
            {(
              [
                { id: "dual", label: "Dual Comparison" },
                { id: "scatter", label: "Efficiency vs Landing" },
                { id: "breakdown", label: "Bribe Breakdown" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setChartMode(mode.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  chartMode === mode.id
                    ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/30"
                    : "text-slate-400 hover:text-white border border-transparent"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* Layer Filter */}
          <div className="inline-flex rounded-lg bg-white/[0.04] border border-white/10 p-0.5">
            {(
              [
                { id: "all", label: "All (10)" },
                { id: "l1", label: "L1 & Non-EVM" },
                { id: "l2", label: "L2 & ZK" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLayerFilter(f.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  layerFilter === f.id
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Sort Toggle */}
          <button
            type="button"
            onClick={() =>
              setSortBy((prev) =>
                prev === "efficiency" ? "success" : prev === "success" ? "latency" : "efficiency"
              )
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-slate-300 cursor-pointer"
            title="Cycle network sort order"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Sort:{" "}
              {sortBy === "efficiency"
                ? "Bribe ROI"
                : sortBy === "success"
                ? "Success %"
                : "Latency"}
            </span>
          </button>

          {/* Auto-Poll Toggle & Manual Refresh */}
          <button
            type="button"
            onClick={() => setAutoPoll((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono cursor-pointer transition-colors ${
              autoPoll
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-white/[0.04] border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            {autoPoll ? "Live 4s" : "Paused"}
          </button>

          <button
            type="button"
            onClick={() => fetchTelemetry(false)}
            className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 cursor-pointer"
            title="Refresh Telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-cyan-400" : ""}`} />
          </button>
        </div>
      </div>

      {/* Fleet Summary Strip — Flat Structural Grid (No Nested Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            Mean Bribe Efficiency
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-cyan-300 mt-0.5">
            {data ? `${data.summary.avgBribeEfficiencyRatio.toFixed(2)}x` : "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Top: {data?.summary.topEfficiencyChain ?? "Solana"}
          </div>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            Mean Bundle Success
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
            {data ? `${data.summary.avgBundleSuccessRatePct.toFixed(2)}%` : "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Top: {data?.summary.topSuccessChain ?? "Base"}
          </div>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            24h Bundles Landed
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-white mt-0.5">
            {data ? data.summary.totalBundlesLanded24h.toLocaleString() : "—"}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            of {data ? data.summary.totalBundlesSubmitted24h.toLocaleString() : "—"} submitted
          </div>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            Zero-Gas Reverts Saved
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-amber-300 mt-0.5">
            {data ? data.summary.totalRevertsSaved24h.toLocaleString() : "—"}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            $0 wasted on dropped bundles
          </div>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            Mean Inclusion Latency
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-100 mt-0.5">
            {data ? `${data.summary.avgLatencyMs} ms` : "—"}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            {data?.summary.frontRunBotsBlocked ?? 0} front-run bots blocked
          </div>
        </div>
      </div>

      {/* Main D3 Canvas */}
      {error ? (
        <div className="py-10 px-4 text-center border border-rose-500/30 rounded-xl bg-rose-950/20 space-y-3">
          <p className="text-sm text-rose-200">{error}</p>
          <button
            type="button"
            onClick={() => fetchTelemetry(false)}
            className="px-3.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-xs font-medium text-rose-100 cursor-pointer"
          >
            Retry Telemetry Fetch
          </button>
        </div>
      ) : loading && !data ? (
        <div className="h-[340px] w-full rounded-xl bg-white/[0.02] border border-white/5 animate-pulse flex items-center justify-center text-xs text-slate-500 font-mono">
          Loading D3.js telemetry vectors...
        </div>
      ) : (
        <div ref={chartWrapperRef} className="relative w-full overflow-hidden">
          <svg
            ref={svgRef}
            className="w-full block select-none"
            role="img"
            aria-label="D3.js MEV Bribe Efficiency and Bundle Success Rate visualization across monitored networks"
          />

          {/* Interactive D3 Hover Tooltip */}
          {tooltip && (
            <div
              className="pointer-events-none absolute z-20 w-64 rounded-xl bg-slate-950/95 border border-white/15 p-3 shadow-2xl text-xs space-y-2"
              style={{ left: tooltip.x, top: tooltip.y }}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="font-bold text-white">{tooltip.item.chain}</span>
                <span className="font-mono text-[11px] text-slate-400">
                  {tooltip.item.layer} · {tooltip.item.avgLatencyMs}ms
                </span>
              </div>
              <div className="grid grid-cols-2 gap-y-1 text-[11px] font-mono tabular-nums">
                <span className="text-slate-400">Bribe ROI:</span>
                <span className="text-right font-semibold text-cyan-300">
                  {tooltip.item.bribeEfficiencyRatio.toFixed(2)}x
                </span>
                <span className="text-slate-400">Bundle Success:</span>
                <span className="text-right font-semibold text-emerald-400">
                  {tooltip.item.bundleSuccessRatePct.toFixed(2)}%
                </span>
                <span className="text-slate-400">Avg Bribe / Net:</span>
                <span className="text-right text-slate-200">
                  ${tooltip.item.avgBribeUSD.toFixed(2)} / ${tooltip.item.avgNetProfitUSD.toFixed(0)}
                </span>
                <span className="text-slate-400">Landed / Sub:</span>
                <span className="text-right text-slate-200">
                  {tooltip.item.bundlesLanded24h.toLocaleString()} / {tooltip.item.bundlesSubmitted24h.toLocaleString()}
                </span>
                <span className="text-slate-400">Relay:</span>
                <span className="text-right text-slate-300 truncate">{tooltip.item.primaryRelay}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Selected Network Drilldown Strip with D3 Sparkline */}
      {activeNetwork && (
        <div className="pt-4 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-white">{activeNetwork.chain}</span>
              <span className="text-slate-500">·</span>
              <span className="font-mono text-slate-400">{activeNetwork.primaryRelay}</span>
              <span className="text-slate-500">·</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {activeNetwork.mevShareRebatePct}% MEV-Share Rebate
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              ${activeNetwork.unitLoanUSD.toLocaleString()} Unit Loan · Avg Builder Bid $
              {activeNetwork.avgBribeUSD.toFixed(2)} ({activeNetwork.bribeShareOfGrossPct.toFixed(2)}% of gross) ·
              Retained Net +${activeNetwork.avgNetProfitUSD.toFixed(2)} ·{" "}
              {activeNetwork.zeroGasRevertsSaved24h.toLocaleString()} zero-gas reverts avoided
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                12-Block Bribe Efficiency Trend
              </div>
              <div className="text-xs font-mono tabular-nums text-cyan-300 font-semibold">
                {activeNetwork.bribeEfficiencyRatio.toFixed(2)}x current
              </div>
            </div>
            <svg ref={sparkSvgRef} className="w-[170px] h-[36px] shrink-0" aria-hidden="true" />
          </div>
        </div>
      )}

      {/* Compact Tabular Numeric Ledger */}
      {filteredNetworks.length > 0 && (
        <div className="pt-2 border-t border-white/10 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-3 font-medium">Network</th>
                <th className="py-2 px-3 font-medium">Primary Private Relay</th>
                <th className="py-2 px-3 text-right font-medium">Bribe ROI</th>
                <th className="py-2 px-3 text-right font-medium">Bribe Share</th>
                <th className="py-2 px-3 text-right font-medium">Avg Bribe</th>
                <th className="py-2 px-3 text-right font-medium">Bundle Success</th>
                <th className="py-2 px-3 text-right font-medium">Landed / Sub</th>
                <th className="py-2 pl-3 text-right font-medium">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums">
              {filteredNetworks.map((row) => {
                const isSelected = row.chain === activeNetwork?.chain;
                return (
                  <tr
                    key={row.chain}
                    onClick={() => setSelectedChain(row.chain)}
                    className={`h-9 cursor-pointer transition-colors ${
                      isSelected ? "bg-cyan-500/[0.08]" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <td className="py-2 pr-3 font-sans font-medium text-white whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="w-3 h-3 text-slate-500" />
                        {row.chain}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-sans text-slate-300 truncate max-w-[200px]">
                      {row.primaryRelay}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-cyan-300">
                      {row.bribeEfficiencyRatio.toFixed(2)}x
                    </td>
                    <td className="py-2 px-3 text-right text-slate-300">
                      {row.bribeShareOfGrossPct.toFixed(2)}%
                    </td>
                    <td className="py-2 px-3 text-right text-amber-300">
                      ${row.avgBribeUSD.toFixed(2)}
                    </td>
                    <td
                      className={`py-2 px-3 text-right font-semibold ${
                        row.bundleSuccessRatePct >= 96
                          ? "text-emerald-400"
                          : row.bundleSuccessRatePct >= 94
                          ? "text-teal-300"
                          : "text-amber-400"
                      }`}
                    >
                      {row.bundleSuccessRatePct.toFixed(2)}%
                    </td>
                    <td className="py-2 px-3 text-right text-slate-300">
                      {row.bundlesLanded24h.toLocaleString()} / {row.bundlesSubmitted24h.toLocaleString()}
                    </td>
                    <td className="py-2 pl-3 text-right text-slate-400">
                      {row.avgLatencyMs}ms
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
