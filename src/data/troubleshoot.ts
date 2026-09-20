import type { LucideIcon } from "lucide-react";
import {
  ArrowDownUp,
  Cog,
  Gauge,
  LocateFixed,
  Move3d,
  RotateCw,
} from "lucide-react";

export type SymptomId = "startup" | "running" | "highspeed";

export interface CheckItem {
  step: number;
  icon: LucideIcon;
  title: string;
  intro: string;
  howTo: string[];
  resultHint: string;
  param: string | null;
  paramValue: string | null;
}

export interface Symptom {
  id: SymptomId;
  tag: string;
  title: string;
  desc: string;
  order: CheckItem[];
}

export const SYMPTOMS: Symptom[] = [
  {
    id: "startup",
    tag: "刚启动",
    title: "启动瞬间立即报警",
    desc: "一给运行命令或刚低速运行就报 F07452，多与反馈信号、机械卡死或参数设置有关。",
    order: [
      {
        step: 1,
        icon: LocateFixed,
        title: "编码器反馈检查",
        intro: "确认速度反馈是否真实、接线与参数是否匹配，这是排除误判的第一步。",
        howTo: [
          "检查编码器接线、插头和屏蔽层是否松动或破损。",
          "核对 P0300 电机类型、P0400 编码器类型与现场设备一致。",
          "查看 r0061 实际转速，手动盘轴观察数值是否随方向正确变化。",
          "若反馈在电机未转动时跳变，优先怀疑编码器或信号线受干扰。",
        ],
        resultHint: "反馈读数正常且方向正确，说明编码器反馈无问题，继续下一项。",
        param: "P0400",
        paramValue: "编码器类型（增量式 / TTL / 绝对值）",
      },
      {
        step: 2,
        icon: Cog,
        title: "机械卡死检查",
        intro: "负载是否被机械卡死或抱闸未释放，会造成跟随误差瞬间超差。",
        howTo: [
          "断电后手动盘动电机轴，判断是否转动顺畅、有无异响。",
          "检查抱闸/制动器是否已完全释放，确认释放信号正常。",
          "检查传动机构（联轴器、皮带、减速机、丝杠）有无卡滞或松动。",
          "确认电机侧与负载侧机械连接可靠，无打滑。",
        ],
        resultHint: "机械转动顺畅且无卡滞，说明不是机械问题，继续下一项。",
        param: null,
        paramValue: null,
      },
      {
        step: 3,
        icon: ArrowDownUp,
        title: "加减速参数调整",
        intro: "加减速时间过短，电机来不及跟随设定值，会触发跟随误差超差。",
        howTo: [
          "查看当前加减速时间 P1120 / P1121 设置值。",
          "适当延长加减速时间，再观察是否仍报警。",
          "若启停斜坡过陡，可结合加速力矩限制、P1520 / P1521 调整。",
          "每次修改只调整一项，便于确认改善效果。",
        ],
        resultHint: "延长加减速时间后不再报警，说明原斜坡过陡，记录并保留设置。",
        param: "P1120 / P1121",
        paramValue: "斜坡上升 / 下降时间",
      },
    ],
  },
  {
    id: "running",
    tag: "运行中",
    title: "运行一段后报警",
    desc: "运行稳定后才触发，多与公差阈值过小、动态超调或机械异常累积有关。",
    order: [
      {
        step: 1,
        icon: ArrowDownUp,
        title: "加减速参数调整",
        intro: "运行中出现超调或负载波动时，先从斜坡与力矩限制判断是否跟得上。",
        howTo: [
          "观察报警发生时是否处于加速、减速或负载突变阶段。",
          "适当调整加减速时间 P1120 / P1121，平滑转速过渡。",
          "配合 P1520 / P1521 力矩限值，避免瞬时跟随不足。",
        ],
        resultHint: "调整斜坡与力矩后运行平稳，说明动态跟随不足，记录参数。",
        param: "P1120 / P1121",
        paramValue: "斜坡上升 / 下降时间",
      },
      {
        step: 2,
        icon: Gauge,
        title: "p2546 公差设置",
        intro: "跟随误差公差窗口过小，正常动态误差也可能触发报警。",
        howTo: [
          "查看 P2546 跟随误差公差带设置值。",
          "对比 r0061 实际转速与设定值在稳态时的偏差。",
          "若稳态偏差已接近阈值，适当放宽 P2546 公差窗口。",
          "参照电机额定转速，避免把公差设得过紧或过松。",
        ],
        resultHint: "放宽公差后报警消失且速度仍稳定，说明原公差窗口过紧。",
        param: "P2546",
        paramValue: "跟随误差公差带",
      },
      {
        step: 3,
        icon: LocateFixed,
        title: "编码器反馈检查",
        intro: "运行中偶发报警时，反馈干扰或丢步是常见来源。",
        howTo: [
          "观察报警出现时 r0061 有无瞬间跳变。",
          "检查编码器屏蔽接地，避免与动力线并行走线。",
          "确认编码器本身有无老化、油污或间隙过大。",
        ],
        resultHint: "反馈稳定无跳变，说明反馈可靠，继续排查机械。",
        param: "P0400",
        paramValue: "编码器类型",
      },
      {
        step: 4,
        icon: Move3d,
        title: "位置控制方向检查",
        intro: "运行中方向反转或位置环极性错误，会积累出明显的跟随误差。",
        howTo: [
          "确认 P0410 编码器方向与电机实际转向一致。",
          "检查位置控制相关方向极性设置是否与机械方向匹配。",
          "对照反向运行时 r0061 是否同步反向，判断极性是否错误。",
        ],
        resultHint: "方向与极性一致、正反转跟随正常，说明方向设置正确。",
        param: "P0410",
        paramValue: "编码器旋转方向",
      },
    ],
  },
  {
    id: "highspeed",
    tag: "高速时",
    title: "高速运行时报 F07452",
    desc: "仅在高速段触发，通常与编码器分辨率、方向或公差在高转速下的表现有关。",
    order: [
      {
        step: 1,
        icon: LocateFixed,
        title: "编码器反馈检查",
        intro: "高速时反馈信号失真或分辨率不足，最容易造成跟随误差超差。",
        howTo: [
          "检查高速段 r0061 与设定值偏差是否突然增大。",
          "核对 P0408 编码器每转脉冲数，确认分辨率是否足够。",
          "检查高速时屏蔽、接地与走线，排除电磁干扰。",
        ],
        resultHint: "高速反馈平稳且匹配设定值，说明反馈可靠。",
        param: "P0408",
        paramValue: "编码器每转脉冲数",
      },
      {
        step: 2,
        icon: Move3d,
        title: "位置控制方向检查",
        intro: "高速时方向反转或极性不一致，偏差会被放大而触发报警。",
        howTo: [
          "确认 P0410 编码器方向与高速实际转向一致。",
          "验证反向高速运行时 r0061 是否同步反向。",
          "排查减速机、丝杠方向与反馈方向是否相反。",
        ],
        resultHint: "正反向高速跟随一致，说明方向极性正确。",
        param: "P0410",
        paramValue: "编码器旋转方向",
      },
      {
        step: 3,
        icon: ArrowDownUp,
        title: "加减速参数调整",
        intro: "高速段斜坡或力矩限制过紧，会造成高速下跟不上的偏差。",
        howTo: [
          "关注高速段加减速时机的跟随表现。",
          "适当调整 P1120 / P1121，尤其关注高速区间。",
          "必要时配合力矩限值 P1520 / P1521 平滑加速。",
        ],
        resultHint: "调整后高速段跟随正常，说明斜坡设置过陡。",
        param: "P1120 / P1121",
        paramValue: "斜坡上升 / 下降时间",
      },
      {
        step: 4,
        icon: Gauge,
        title: "p2546 公差设置",
        intro: "高速下允许的跟随误差应相应放大，公差过紧会在高速段误报。",
        howTo: [
          "查看 P2546 公差带是否针对高速工况偏小。",
          "对比高速稳态 r0061 与设定值的实际偏差。",
          "按工况适当放宽 P2546，同时保持稳态精度。",
        ],
        resultHint: "放宽后高速不再误报且精度满足，说明公差需按工况适配。",
        param: "P2546",
        paramValue: "跟随误差公差带",
      },
    ],
  },
];

export const WARNING_NOTE =
  "参数修改请先做好记录与备份；如需调整公差或方向，建议在空载条件下验证后再带载运行。";
