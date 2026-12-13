const LINE_CHART_PLOT_WIDTH = 550;
const LINE_CHART_PLOT_HEIGHT = 140;

const STATUS_SERIES = [
  { apiKey: "UNALLOCATED", label: "Un-allocated", color: "#B983FF" },
  { apiKey: "ACTIVE", label: "Active", color: "#22C55E" },
  { apiKey: "CONVERTED", label: "Converted", color: "#FB923C" },
  { apiKey: "INACTIVE", label: "Inactive", color: "#2563EB" },
  { apiKey: "VOID", label: "Void", color: "#EAB308" },
];

const DONUT_COLORS = [
  "#B983FF",
  "#2563EB",
  "#22C55E",
  "#FB923C",
  "#EAB308",
  "#EC4899",
  "#14B8A6",
  "#F43F5E",
];

const LEAD_STATUSES = ["UNALLOCATED", "ACTIVE", "CONVERTED", "VOID", "INACTIVE"];

export const formatDashboardPercent = (count, total) => {
  if (!total) {
    return "00.00%";
  }

  const percent = ((count / total) * 100).toFixed(2);
  const [integerPart, decimalPart] = percent.split(".");
  return `${integerPart.padStart(2, "0")}.${decimalPart}%`;
};

export const aggregateCampaignStats = (campaigns = []) => {
  const leadsByStatus = Object.fromEntries(LEAD_STATUSES.map((status) => [status, 0]));
  let totalLeads = 0;

  campaigns.forEach((campaign) => {
    totalLeads += campaign.totalLeads ?? 0;
    LEAD_STATUSES.forEach((status) => {
      leadsByStatus[status] += campaign.leadsByStatus?.[status] ?? 0;
    });
  });

  return { leadsByStatus, totalLeads };
};

const getSummaryStats = (campaigns = [], isAllCampaigns) => {
  if (isAllCampaigns) {
    return aggregateCampaignStats(campaigns);
  }

  const campaign = campaigns[0];
  return {
    totalLeads: campaign?.totalLeads ?? 0,
    leadsByStatus: campaign?.leadsByStatus ?? Object.fromEntries(LEAD_STATUSES.map((status) => [status, 0])),
  };
};

export const buildSummaryCards = (campaigns, isAllCampaigns, cardIcons) => {
  const { totalLeads, leadsByStatus } = getSummaryStats(campaigns, isAllCampaigns);

  return [
    {
      label: "All",
      value: String(totalLeads),
      percent: formatDashboardPercent(totalLeads, totalLeads),
      icon: cardIcons.all,
    },
    {
      label: "Un-allocated",
      value: String(leadsByStatus.UNALLOCATED ?? 0),
      percent: formatDashboardPercent(leadsByStatus.UNALLOCATED ?? 0, totalLeads),
      icon: cardIcons.unallocated,
    },
    {
      label: "Active",
      value: String(leadsByStatus.ACTIVE ?? 0),
      percent: formatDashboardPercent(leadsByStatus.ACTIVE ?? 0, totalLeads),
      icon: cardIcons.active,
    },
    {
      label: "Converted",
      value: String(leadsByStatus.CONVERTED ?? 0),
      percent: formatDashboardPercent(leadsByStatus.CONVERTED ?? 0, totalLeads),
      icon: cardIcons.converted,
    },
    {
      label: "Void",
      value: String(leadsByStatus.VOID ?? 0),
      percent: formatDashboardPercent(leadsByStatus.VOID ?? 0, totalLeads),
      icon: cardIcons.void,
    },
    {
      label: "Inactive",
      value: String(leadsByStatus.INACTIVE ?? 0),
      percent: formatDashboardPercent(leadsByStatus.INACTIVE ?? 0, totalLeads),
      icon: cardIcons.inactive,
    },
  ];
};

const buildDonutConic = (segments) => {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  if (!total) {
    return "conic-gradient(#E5E7EB 0deg 360deg)";
  }

  let current = 0;
  const stops = segments.map((segment) => {
    const start = (current / total) * 360;
    current += segment.value;
    const end = (current / total) * 360;
    return `${segment.color} ${start}deg ${end}deg`;
  });

  return `conic-gradient(${stops.join(", ")})`;
};

export const buildDonutChart = (campaigns = []) => {
  const segments = campaigns
    .filter((campaign) => (campaign.totalLeads ?? 0) > 0)
    .map((campaign, index) => ({
      label: campaign.campaignName,
      color: DONUT_COLORS[index % DONUT_COLORS.length],
      value: campaign.totalLeads ?? 0,
    }));

  return {
    legend: segments.map((segment) => ({
      label: segment.label,
      color: segment.color,
    })),
    conic: buildDonutConic(segments),
  };
};

const getLineChartX = (index, pointCount) => {
  if (pointCount <= 1) {
    return 0;
  }

  return (index / (pointCount - 1)) * LINE_CHART_PLOT_WIDTH;
};

/** Show day only on x-axis (e.g. "05" from "05/06/2026"). */
const formatLineChartXAxisLabel = (label) => {
  if (label == null) {
    return label;
  }

  const text = String(label).trim();
  const slashOrDash = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (slashOrDash) {
    return slashOrDash[1].padStart(2, "0");
  }

  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return iso[3];
  }

  return text;
};

const buildFlatLineSeries = () => STATUS_SERIES.map((series) => ({
  label: series.label,
  color: series.color,
  points: Array.from({ length: 10 }, (_, index) => {
    const x = getLineChartX(index, 10);
    return `${x},${LINE_CHART_PLOT_HEIGHT}`;
  }).join(" "),
}));

export const buildLineChart = (chart) => {
  const defaultYVals = [1, 2, 3, 4, 5];
  let apiYVals = chart?.yAxisValues?.length ? chart.yAxisValues : defaultYVals;
  
  let plotYVals = [...apiYVals];
  if (plotYVals[0] !== 0) {
    plotYVals = [0, ...plotYVals];
  }

  const xAxisLabels = (chart?.xAxisLabels ?? []).map(formatLineChartXAxisLabel);

  if (!chart?.dataPoints?.length) {
    return {
      xAxisLabels,
      yAxisLabels: [...plotYVals].reverse().map(String),
      lineSeries: buildFlatLineSeries(),
    };
  }

  const maxY = Math.max(...plotYVals, 1);
  const pointCount = chart.dataPoints.length;

  const lineSeries = STATUS_SERIES.map((series) => {
    return {
      label: series.label,
      color: series.color,
      points: chart.dataPoints.map((point, index) => {
        const value = point.countsByStatus?.[series.apiKey] ?? 0;
        const x = getLineChartX(index, pointCount);
        const y = LINE_CHART_PLOT_HEIGHT - (value / Math.max(maxY, 1)) * LINE_CHART_PLOT_HEIGHT;
        return `${x},${y}`;
      }).join(" "),
    };
  });

  return {
    xAxisLabels,
    yAxisLabels: [...plotYVals].reverse().map(String),
    lineSeries,
  };
};
