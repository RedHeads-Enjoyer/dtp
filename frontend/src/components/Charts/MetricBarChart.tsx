import "./styles.css";
import {
  Bar, BarChart, CartesianGrid, LabelList, Rectangle, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

type MetricBar = {
  name: string;
  MAE?: number;
  MASE?: number;
  value?: number;
  isBest?: boolean;
};

type MetricBarChartProps = {
  title: string;
  dataKey: "MAE" | "MASE" | "value";
  data: MetricBar[];
  color: string;
  horizontal?: boolean;
};

export const MetricBarChart = ({title, dataKey, data, color, horizontal = false}: MetricBarChartProps) => {
  const formatTick = new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 4,
  });

  return (  <div style={{ minWidth: 0 }}>
    <p className="title">{title}</p>
    <ResponsiveContainer
      width="100%"
      height={horizontal ? Math.max(240, data.length * 32 + 40) : 240}
    >
      <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={horizontal}
          horizontal={!horizontal}
        />
        {horizontal ? (
          <XAxis
            type="number"
            domain={["dataMin < 0 ? dataMin : 0", "dataMax > 0 ? dataMax : 0"]}
            tickFormatter={(value: number) => formatTick.format(value)}
          />
        ) : (
          <XAxis dataKey="name" />
        )}
        {horizontal ? (
          <YAxis type="category" dataKey="name" interval={0} width={200} />
        ) : (
          <YAxis />
        )}
        <Tooltip
          formatter={(value) =>
            typeof value === "number" ? formatTick.format(value) : value
          }
        />
        {horizontal && <ReferenceLine x={0} stroke="#94a3b8" />}
        <Bar
          dataKey={dataKey}
          name={title}
          shape={(props) => (
            <Rectangle
              {...props}
              fill={props.payload?.isBest ? "#16a34a" : color}
              radius={4}
            />
          )}
        >
          {!horizontal && (
            <LabelList
              dataKey={dataKey}
              position="insideTop"
              offset={8}
              fill="#fff"
              fontSize={13}
              fontWeight={600}
              formatter={(value) =>
                typeof value === "number" ? formatTick.format(value) : ""
              }
            />
          )}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </div>
)
}
