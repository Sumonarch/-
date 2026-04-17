<template>
  <div class="sw-panel">
    <div class="sw-panel__head">
      <span class="sw-panel__meta">
        <span class="sw-panel__label">格口状态</span>
        <span v-if="putWallNo" class="sw-panel__tag">{{ putWallNo }}</span>
      </span>
    </div>
    <div class="sw-panel__body">
      <div v-if="!hasWall" class="sw-placeholder">
        <div class="sw-placeholder__grid" aria-hidden="true">
          <div v-for="n in 24" :key="n" class="sw-placeholder__cell" />
        </div>
        <p class="sw-placeholder__text">暂无格口主数据</p>
        <p class="sw-placeholder__hint">请在系统中维护「播种墙格口」后刷新大屏</p>
      </div>
      <template v-else>
        <div class="sw-main">
          <div class="sw-zones">
            <div
              v-for="(sec, si) in zoneSections"
              :key="si"
              class="sw-zone"
            >
              <div class="sw-zone__title">
                <span class="sw-zone__badge">{{ sec.zone }}</span>
                <span class="sw-zone__count">{{ sec.ports.length }} 格</span>
              </div>
              <div
                class="sw-grid"
                :style="gridSectionStyle(sec.ports.length)"
              >
                <div
                  v-for="(p, i) in sec.ports"
                  :key="si + '-' + i"
                  class="sw-cell"
                  :class="'sw-cell--' + cellState(p)"
                  :title="cellTitle(p)"
                >
                  <div class="sw-cell__code">{{ cellPortCode(p) }}</div>
                  <div class="sw-cell__l1">{{ p.line1 || p.Line1 || cellStatusFallback(p) }}</div>
                  <div v-if="p.line2 || p.Line2" class="sw-cell__l2">{{ p.line2 || p.Line2 }}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="sw-summary">
            <div class="sw-summary__title">作业信息</div>
            <div class="sw-summary__row"><span>波次</span><em>{{ sumWave }}</em></div>
            <div class="sw-summary__row"><span>SKU</span><em>{{ sumSku }}</em></div>
            <div class="sw-summary__row"><span>需求数</span><em>{{ formatQty(sumRequired) }}</em></div>
            <div class="sw-summary__row"><span>完成数</span><em>{{ formatQty(sumCompleted) }}</em></div>
            <div class="sw-summary__row"><span>亮灯格口</span><em class="em-light">{{ sumActiveSlots || '—' }}</em></div>
            <div class="sw-summary__row"><span>异常</span><em :class="{ bad: sumExceptions > 0 }">{{ sumExceptions }}</em></div>
          </div>
        </div>
        <div class="sw-legend">
          <span><i class="dot d0" />空闲</span>
          <span><i class="dot d1" />订单</span>
          <span><i class="dot d2" />亮灯</span>
          <span><i class="dot d3" />锁定</span>
          <span><i class="dot d4" />停用</span>
        </div>
      </template>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SowingWallPanel',
  props: {
    data: { type: Object, default: null }
  },
  computed: {
    hasWall () {
      const d = this.data
      if (!d) return false
      return !!(d.hasData ?? d.HasData)
    },
    ports () {
      const d = this.data
      if (!d) return []
      return d.ports || d.Ports || []
    },
    zoneSections () {
      const list = this.ports
      if (!list.length) return []
      const order = []
      const map = new Map()
      for (const p of list) {
        const z = this.portZone(p)
        if (!map.has(z)) {
          map.set(z, [])
          order.push(z)
        }
        map.get(z).push(p)
      }
      return order.map(zone => ({ zone, ports: map.get(zone) }))
    },
    summary () {
      const d = this.data
      if (!d) return {}
      return d.summary || d.Summary || {}
    },
    putWallNo () {
      const d = this.data
      if (!d) return ''
      return d.putWallNo || d.PutWallNo
    },
    sumWave () {
      const s = this.summary
      return (s.wave || s.Wave) || '—'
    },
    sumSku () {
      const s = this.summary
      return (s.sku || s.Sku) || '—'
    },
    sumRequired () {
      const s = this.summary
      const v = s.requiredQty != null ? s.requiredQty : s.RequiredQty
      return v != null ? v : 0
    },
    sumCompleted () {
      const s = this.summary
      const v = s.completedQty != null ? s.completedQty : s.CompletedQty
      return v != null ? v : 0
    },
    sumActiveSlots () {
      const s = this.summary
      return (s.activeSlots || s.ActiveSlots) || ''
    },
    sumExceptions () {
      const s = this.summary
      const v = s.exceptionCount != null ? s.exceptionCount : s.ExceptionCount
      return v != null ? v : 0
    }
  },
  methods: {
    portZone (p) {
      const z = p.zone != null && String(p.zone).trim() !== '' ? p.zone : p.Zone
      if (z != null && String(z).trim() !== '') return String(z).trim()
      return '—'
    },
    cellState (p) {
      const v = p.visualState != null ? p.visualState : p.VisualState
      const n = v != null ? Number(v) : 0
      if (n === 4) return 4
      if (n >= 0 && n <= 3) return n
      return 0
    },
    cellPortCode (p) {
      const full = (p.portCode || p.PortCode || '').trim()
      const no = (p.portNo || p.PortNo || '').trim()
      return full || no || '—'
    },
    cellStatusFallback (p) {
      const no = (p.portNo || p.PortNo || '').trim()
      return no || '—'
    },
    cellTitle (p) {
      const code = p.portCode || p.PortCode || ''
      const no = p.portNo || p.PortNo || ''
      const l1 = p.line1 || p.Line1 || ''
      return [code || no, l1].filter(Boolean).join(' · ')
    },
    formatQty (n) {
      if (n == null || Number.isNaN(Number(n))) return '0'
      return Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 })
    },
    /** 列数：排成横向略长的矩形阵（如 12 格→6×2），避免 auto-fill 参差不齐 */
    gridColumnCount (n) {
      const c = Number(n) || 0
      if (c <= 0) return 6
      if (c <= 6) return c
      if (c <= 18) return 6
      if (c <= 32) return 8
      if (c <= 48) return 8
      return Math.min(12, Math.max(8, Math.ceil(Math.sqrt(c * 1.3))))
    },
    gridSectionStyle (count) {
      const cols = this.gridColumnCount(count)
      return {
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`
      }
    }
  }
}
</script>

<style lang="less" scoped>
.sw-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: rgba(26, 33, 45, 0.92);
  border-radius: 4px;
  border: 1px solid rgba(0, 212, 255, 0.22);
  overflow: hidden;
  box-shadow: inset 0 0 48px rgba(0, 212, 255, 0.04);
}
.sw-panel__head {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: 6px 12px 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
}
.sw-panel__meta {
  display: flex;
  align-items: center;
  gap: 10px;
}
.sw-panel__label {
  font-size: 12px;
  color: #6b7c99;
  letter-spacing: 1px;
}
.sw-panel__tag {
  font-size: 12px;
  color: #00d4ff;
  border: 1px solid rgba(0, 212, 255, 0.35);
  padding: 2px 10px;
  border-radius: 2px;
  max-width: 420px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sw-panel__body {
  flex: 1;
  min-height: 0;
  padding: 8px 10px 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sw-placeholder {
  flex: 1;
  min-height: 280px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 24px 16px;
}
.sw-placeholder__grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
  width: 100%;
  max-width: 720px;
  opacity: 0.35;
}
.sw-placeholder__cell {
  aspect-ratio: 1;
  border-radius: 4px;
  border: 1px dashed rgba(0, 212, 255, 0.35);
  background: rgba(0, 212, 255, 0.04);
}
.sw-placeholder__text {
  margin: 0;
  font-size: 15px;
  color: #9fb3c8;
}
.sw-placeholder__hint {
  margin: 0;
  font-size: 12px;
  color: #5c6f89;
}

.sw-main {
  display: flex;
  gap: 12px;
  min-height: 0;
  flex: 1;
  overflow: hidden;
}
.sw-zones {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-right: 4px;
}
.sw-zone__title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 6px;
}
.sw-zone__badge {
  font-size: 12px;
  font-weight: 600;
  color: #00d4ff;
  letter-spacing: 2px;
  padding: 2px 8px;
  border: 1px solid rgba(0, 212, 255, 0.4);
  border-radius: 2px;
  background: rgba(0, 212, 255, 0.08);
}
.sw-zone__count {
  font-size: 11px;
  color: #5c6f89;
}
.sw-grid {
  display: grid;
  gap: 8px;
  align-content: start;
  width: 100%;
}
.sw-cell {
  border-radius: 4px;
  padding: 4px 5px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 10px;
  line-height: 1.25;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  aspect-ratio: 1;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  transition: box-shadow 0.2s ease, border-color 0.2s ease;
}
.sw-cell--0 { background: rgba(45, 90, 71, 0.5); color: #b8e0c8; }
.sw-cell--1 { background: rgba(13, 110, 158, 0.52); color: #b8e4ff; }
.sw-cell--2 {
  background: rgba(154, 123, 42, 0.62);
  color: #ffe8a8;
  border-color: rgba(255, 200, 80, 0.45);
  animation: sw-pulse 1.6s ease-in-out infinite;
}
.sw-cell--3 { background: rgba(154, 45, 45, 0.52); color: #ffb8b8; }
.sw-cell--4 {
  background: rgba(60, 65, 78, 0.72);
  color: #6b7c99;
  border-style: dashed;
  opacity: 0.92;
}
@keyframes sw-pulse {
  0%, 100% { box-shadow: 0 0 6px rgba(255, 176, 32, 0.25); }
  50% { box-shadow: 0 0 14px rgba(255, 200, 80, 0.55); }
}
.sw-cell__code {
  font-size: 9px;
  font-weight: 600;
  color: #e8f4ff;
  line-height: 1.2;
  word-break: break-all;
  overflow-wrap: anywhere;
  max-width: 100%;
  max-height: 2.6em;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.sw-cell__l1 {
  font-weight: 600;
  font-size: 10px;
  word-break: break-word;
  overflow-wrap: anywhere;
  max-width: 100%;
  margin-top: 2px;
}
.sw-cell__l2 {
  opacity: 0.88;
  font-size: 9px;
  margin-top: 2px;
  word-break: break-word;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.sw-summary {
  width: 158px;
  flex-shrink: 0;
  padding: 10px 12px;
  background: rgba(10, 14, 26, 0.82);
  border: 1px solid rgba(0, 212, 255, 0.2);
  border-radius: 4px;
  font-size: 12px;
  color: #9fb3c8;
  align-self: stretch;
  overflow: auto;
}
.sw-summary__title {
  font-size: 12px;
  color: #00d4ff;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.sw-summary__row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  span { color: #6b7c99; flex-shrink: 0; }
  em {
    font-style: normal;
    text-align: right;
    word-break: break-all;
    color: #e8f4ff;
  }
  .em-light { color: #ffb020; }
  .bad { color: #ff5c5c; font-weight: 600; }
}
.sw-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 11px;
  color: #8da4bf;
  flex-shrink: 0;
  .dot {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 2px;
    margin-right: 4px;
    vertical-align: middle;
  }
  .d0 { background: #2d5a47; }
  .d1 { background: #0d6e9e; }
  .d2 { background: #9a7b2a; }
  .d3 { background: #9a2d2d; }
  .d4 { background: #3c414e; border: 1px dashed #5c6f89; }
}
</style>
