<template>
  <div class="asrs-panel">
    <div class="asrs-panel__head">
      <div class="asrs-panel__head-main">
        <span class="asrs-panel__title">立体库 + 堆垛机</span>
      </div>
      <div v-if="hudHasRows" class="asrs-hud">
        <div class="asrs-hud__row">
          <span class="lbl">堆垛机</span>
          <span :class="['val', stateClass]">{{ stateLabel }}</span>
        </div>
        <div class="asrs-hud__row">
          <span class="lbl">位置</span>
          <span class="val mono">列 {{ colText }} · 层 {{ layerText }}</span>
        </div>
        <div class="asrs-hud__row">
          <span class="lbl">任务</span>
          <span class="val mono">{{ taskTypeText }}</span>
        </div>
        <div class="asrs-hud__row">
          <span class="lbl">目标</span>
          <span class="val mono asrs-hud__target" :title="targetLocText">{{ targetLocText }}</span>
        </div>
        <div class="asrs-hud__sys" :class="{ ok: systemOk }">
          {{ systemOk ? '系统正常' : '系统异常' }}
        </div>
      </div>
    </div>
    <div class="asrs-panel__body">
      <div v-if="!vdata || !vdata.hasData" class="asrs-empty">
        暂无立体库示意数据（请维护巷道，并填写堆垛层/列或 Level/Bay 可解析为数字，以及左右侧或库区）
      </div>
      <svg
        v-else
        class="asrs-svg"
        xmlns="http://www.w3.org/2000/svg"
        :viewBox="'0 0 ' + vbW + ' ' + vbH"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <filter id="cellGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="0.8" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <pattern id="aisleStripe" patternUnits="userSpaceOnUse" width="6" height="6">
            <path d="M0 6 L6 0" stroke="rgba(0,212,255,0.07)" stroke-width="1" />
          </pattern>
        </defs>
        <text :x="8" :y="17" fill="#7d8fa8" font-size="11" font-weight="500">左货架 · A库区全部库位</text>
        <text :x="leftW + aisleW + 8" :y="17" fill="#7d8fa8" font-size="11" font-weight="500">右货架 · B库区全部库位</text>

        <g :transform="'translate(0,' + labelH + ')'">
          <rect
            v-for="(item, i) in leftRects"
            :key="'L'+i"
            :x="item.x"
            :y="item.y"
            :width="cw"
            :height="ch"
            :fill="colorOf(item.v)"
            stroke="rgba(0,212,255,0.1)"
            stroke-width="1"
            rx="3"
          />
          <g v-for="(item, i) in leftRects" :key="'Ltw'+i">
            <title>{{ item.code }}</title>
            <text
              class="asrs-cell-label"
              :x="item.x + cw / 2"
              :y="item.y + ch / 2"
              text-anchor="middle"
              pointer-events="none"
            >
              <tspan
                v-if="item.labelSide"
                class="asrs-cell-label__side"
                :x="item.x + cw / 2"
                dy="-0.55em"
                :font-size="svgFontSide"
              >{{ item.labelSide }}</tspan>
              <tspan
                class="asrs-cell-label__lc"
                :x="item.x + cw / 2"
                :dy="item.labelSide ? '1.05em' : '0.25em'"
                :font-size="svgFontLc"
              >{{ item.labelLc }}</tspan>
            </text>
          </g>
          <rect
            v-for="(item, i) in rightRects"
            :key="'R'+i"
            :x="item.x"
            :y="item.y"
            :width="cw"
            :height="ch"
            :fill="colorOf(item.v)"
            stroke="rgba(0,212,255,0.1)"
            stroke-width="1"
            rx="3"
          />
          <g v-for="(item, i) in rightRects" :key="'Rtw'+i">
            <title>{{ item.code }}</title>
            <text
              class="asrs-cell-label"
              :x="item.x + cw / 2"
              :y="item.y + ch / 2"
              text-anchor="middle"
              pointer-events="none"
            >
              <tspan
                v-if="item.labelSide"
                class="asrs-cell-label__side"
                :x="item.x + cw / 2"
                dy="-0.55em"
                :font-size="svgFontSide"
              >{{ item.labelSide }}</tspan>
              <tspan
                class="asrs-cell-label__lc"
                :x="item.x + cw / 2"
                :dy="item.labelSide ? '1.05em' : '0.25em'"
                :font-size="svgFontLc"
              >{{ item.labelLc }}</tspan>
            </text>
          </g>
          <rect
            :x="leftW"
            y="0"
            :width="aisleW"
            :height="rackH"
            fill="url(#aisleStripe)"
            stroke="rgba(0,212,255,0.22)"
            stroke-dasharray="5 4"
            stroke-width="1"
            rx="3"
          />
          <text
            :transform="'translate(' + (leftW + aisleW / 2) + ',' + (rackH / 2) + ') rotate(-90)'"
            fill="rgba(0,212,255,0.35)"
            font-size="11"
            text-anchor="middle"
            dominant-baseline="middle"
            pointer-events="none"
          >巷道</text>
          <g v-if="craneShow" :transform="craneTf">
            <path
              d="M-7 -12 L-7 12 M7 -12 L7 12 M-7 0 L7 0"
              stroke="#f0f6ff"
              stroke-width="2.2"
              fill="none"
              stroke-linecap="round"
              filter="url(#cellGlow)"
            />
          </g>
        </g>
      </svg>

      <div v-if="vdata && vdata.hasData" class="asrs-legend">
        <span><i class="lg lg0" />空闲</span>
        <span><i class="lg lg1" />占用</span>
        <span><i class="lg lg2" />预留</span>
        <span><i class="lg lg3" />故障/锁定</span>
      </div>
    </div>
  </div>
</template>

<script>
const CW = 36
const CH = 30
const GAP = 4
const AISLE = 44
const M = 10
const LABEL_H = 24

export default {
  name: 'AsrsSvgPanel',
  props: {
    visual: { type: Object, default: null },
    hud: { type: Object, default: () => ({}) }
  },
  computed: {
    vdata () {
      const v = this.visual
      if (!v) return null
      return {
        hasData: v.hasData ?? v.HasData,
        layers: v.layers ?? v.Layers ?? 0,
        leftCols: v.leftCols ?? v.LeftCols ?? 0,
        rightCols: v.rightCols ?? v.RightCols ?? 0,
        leftRack: v.leftRack ?? v.LeftRack,
        rightRack: v.rightRack ?? v.RightRack,
        leftLocationCodes: v.leftLocationCodes ?? v.LeftLocationCodes,
        rightLocationCodes: v.rightLocationCodes ?? v.RightLocationCodes,
        layerKeys: v.layerKeys || v.LayerKeys || [],
        leftColumnKeys: v.leftColumnKeys || v.LeftColumnKeys || [],
        rightColumnKeys: v.rightColumnKeys || v.RightColumnKeys || [],
        craneLayerIndex: v.craneLayerIndex ?? v.CraneLayerIndex,
        craneLeftColIndex: v.craneLeftColIndex ?? v.CraneLeftColIndex,
        craneRightColIndex: v.craneRightColIndex ?? v.CraneRightColIndex
      }
    },
    cw () { return CW },
    ch () { return CH },
    aisleW () { return AISLE },
    leftW () {
      const v = this.vdata
      if (!v || !v.hasData) return 0
      const n = v.leftCols || 0
      return n * (CW + GAP) - GAP
    },
    rightW () {
      const v = this.vdata
      if (!v || !v.hasData) return 0
      const n = v.rightCols || 0
      return n * (CW + GAP) - GAP
    },
    layers () {
      return (this.vdata && this.vdata.layers) || 0
    },
    rackH () {
      const L = this.layers
      return L > 0 ? L * (CH + GAP) - GAP : 0
    },
    vbW () {
      return M * 2 + this.leftW + AISLE + this.rightW
    },
    vbH () {
      return LABEL_H + this.rackH + M + 28
    },
    labelH () {
      return LABEL_H
    },
    leftRects () {
      return this.buildRects('left')
    },
    rightRects () {
      return this.buildRects('right')
    },
    hudHasRows () {
      const h = this.hud
      return h != null && typeof h === 'object' && Object.keys(h).length > 0
    },
    craneShow () {
      const v = this.vdata
      return !!(v && v.hasData && v.craneLayerIndex != null)
    },
    craneTf () {
      const v = this.vdata
      if (!v) return ''
      const r = v.craneLayerIndex
      const y = (this.layers - 1 - r) * (CH + GAP) + CH / 2
      let cx = M + this.leftW + AISLE / 2
      if (v.craneLeftColIndex != null) {
        cx = M + v.craneLeftColIndex * (CW + GAP) + CW / 2
      } else if (v.craneRightColIndex != null) {
        cx = M + this.leftW + AISLE + v.craneRightColIndex * (CW + GAP) + CW / 2
      }
      return `translate(${cx},${y})`
    },
    stateLabel () {
      const h = this.hud || {}
      const s = h.schedulerState || h.SchedulerState || ''
      const map = { Idle: '待机', Running: '运行中', Fault: '故障', Pause: '暂停' }
      return map[s] || s || '—'
    },
    stateClass () {
      const h = this.hud || {}
      const s = h.schedulerState || h.SchedulerState || ''
      if (s === 'Running') return 'st-run'
      if (s === 'Fault') return 'st-fault'
      if (s === 'Pause') return 'st-pause'
      return 'st-idle'
    },
    colText () {
      const h = this.hud || {}
      const v = h.posColumn != null ? h.posColumn : h.PosColumn
      return v != null ? String(v) : '—'
    },
    layerText () {
      const h = this.hud || {}
      const v = h.posLayer != null ? h.posLayer : h.PosLayer
      return v != null ? String(v) : '—'
    },
    taskTypeText () {
      const h = this.hud || {}
      return h.taskType || h.TaskType || '—'
    },
    targetLocText () {
      const h = this.hud || {}
      return h.targetLocationCode || h.TargetLocationCode || '—'
    },
    systemOk () {
      const h = this.hud || {}
      if (h.systemNormal !== undefined) return !!h.systemNormal
      if (h.SystemNormal !== undefined) return !!h.SystemNormal
      return true
    },
    /** SVG 用户坐标系字号（与单元格成比例） */
    svgFontSide () {
      return Math.round(Math.max(6.5, Math.min(8.2, CW * 0.19)) * 10) / 10
    },
    svgFontLc () {
      return Math.round(Math.max(8, Math.min(10.8, CW * 0.28)) * 10) / 10
    }
  },
  methods: {
    splitCellCode (code) {
      const t = String(code || '').trim()
      const m = t.match(/^([左右AB])-(\d+)-(\d+)$/)
      if (m) return { side: m[1], lc: `${m[2]}-${m[3]}` }
      if (!t) return { side: '', lc: '—' }
      if (t.length <= 8) return { side: '', lc: t }
      return { side: '', lc: t.slice(0, 3) + '…' }
    },
    pad2 (n) {
      const x = Number(n)
      if (!Number.isFinite(x)) return String(n)
      return String(Math.trunc(x)).padStart(2, '0')
    },
    colorOf (v) {
      const colors = ['#2a4d3f', '#1e5670', '#6b5a28', '#6b2a2a']
      const n = Number(v)
      const i = Number.isFinite(n) ? Math.trunc(n) : 0
      const idx = i >= 0 && i < colors.length ? i : 0
      return colors[idx]
    },
    buildRects (side) {
      const v = this.vdata
      if (!v || !v.hasData) return []
      const rack = side === 'left' ? v.leftRack : v.rightRack
      if (!rack || !rack.length) return []
      let codes = side === 'left' ? v.leftLocationCodes : v.rightLocationCodes
      if (!codes || !Array.isArray(codes)) codes = null
      const layerKeys = Array.isArray(v.layerKeys) ? v.layerKeys : []
      const colKeys = side === 'left'
        ? (Array.isArray(v.leftColumnKeys) ? v.leftColumnKeys : [])
        : (Array.isArray(v.rightColumnKeys) ? v.rightColumnKeys : [])
      const zh = side === 'left' ? 'A' : 'B'
      const baseX = side === 'left' ? M : M + this.leftW + AISLE
      const out = []
      for (let r = 0; r < rack.length; r++) {
        const row = rack[r] || []
        const codeRow = (codes && Array.isArray(codes[r])) ? codes[r] : null
        const y = (this.layers - 1 - r) * (CH + GAP)
        for (let c = 0; c < row.length; c++) {
          let code = (codeRow && codeRow[c] != null) ? String(codeRow[c]).trim() : ''
          if (!code && layerKeys.length > r && colKeys.length > c) {
            code = `${zh}-${this.pad2(layerKeys[r])}-${this.pad2(colKeys[c])}`
          } else if (!code) {
            code = `${zh}-${this.pad2(r + 1)}-${this.pad2(c + 1)}`
          }
          const { side: labelSide, lc: labelLc } = this.splitCellCode(code)
          out.push({
            x: baseX + c * (CW + GAP),
            y,
            v: row[c],
            code,
            labelSide,
            labelLc
          })
        }
      }
      return out
    }
  }
}
</script>

<style lang="less" scoped>
.asrs-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: #1a212d;
  border-radius: 4px;
  border: 1px solid rgba(0, 212, 255, 0.2);
  overflow: hidden;
}
.asrs-panel__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px 16px;
  padding: 10px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.asrs-panel__head-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.asrs-panel__title {
  font-size: 14px;
  color: #b8cce6;
  &::before {
    content: '';
    display: inline-block;
    width: 3px;
    height: 12px;
    background: #00d4ff;
    margin-right: 8px;
    border-radius: 1px;
    vertical-align: middle;
  }
}
.asrs-panel__body {
  flex: 1;
  min-height: 320px;
  padding: 10px 12px 8px;
  display: flex;
  flex-direction: column;
}
.asrs-hud {
  flex: 0 0 auto;
  width: 220px;
  max-width: 100%;
  padding: 8px 10px;
  background: rgba(12, 18, 28, 0.92);
  border: 1px solid rgba(0, 212, 255, 0.2);
  border-radius: 6px;
  font-size: 11px;
  color: #9fb3c8;
  line-height: 1.45;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
}
.asrs-hud__row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 3px;
  .lbl {
    color: #6b7c99;
    flex-shrink: 0;
  }
  .val {
    text-align: right;
    min-width: 0;
    word-break: break-all;
  }
  .val.mono {
    font-family: ui-monospace, 'Cascadia Mono', 'Consolas', monospace;
    font-size: 10.5px;
  }
  .val.st-run { color: #3ecf8e; font-weight: 600; }
  .val.st-fault { color: #ff5c5c; font-weight: 600; }
  .val.st-pause { color: #ffb020; }
  .val.st-idle { color: #00d4ff; }
}
.asrs-hud__target {
  max-width: 132px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.asrs-hud__sys {
  margin-top: 6px;
  padding: 5px 8px;
  border-radius: 4px;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  background: rgba(255, 92, 92, 0.12);
  color: #ff7a7a;
  &.ok {
    background: rgba(62, 207, 142, 0.12);
    color: #3ecf8e;
  }
}
.asrs-empty {
  flex: 1;
  min-height: 280px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7c99;
  font-size: 14px;
  line-height: 1.65;
  text-align: center;
  padding: 32px 28px;
}
.asrs-svg {
  width: 100%;
  height: auto;
  max-height: ~"min(64vh, 620px)";
  flex: 1;
  min-height: 300px;
}
.asrs-cell-label {
  paint-order: stroke fill;
  stroke: rgba(6, 10, 18, 0.55);
  stroke-width: 0.35px;
}
.asrs-cell-label__side {
  fill: rgba(186, 206, 232, 0.82);
  font-weight: 600;
}
.asrs-cell-label__lc {
  fill: #f0f7ff;
  font-weight: 600;
}
.asrs-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 6px 4px 0;
  font-size: 11px;
  color: #8da4bf;
  .lg {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 2px;
    margin-right: 4px;
    vertical-align: middle;
  }
  .lg0 { background: #2a4d3f; }
  .lg1 { background: #1e5670; }
  .lg2 { background: #6b5a28; }
  .lg3 { background: #6b2a2a; }
}
</style>
