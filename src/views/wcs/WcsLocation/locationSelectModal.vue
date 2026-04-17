<template>
  <a-modal
    title="选择库位"
    width="720px"
    :visible="visible"
    :footer="null"
    @cancel="handleClose"
  >
    <a-radio-group
      v-model="areaFilter"
      size="small"
      button-style="solid"
      style="margin-bottom: 12px;"
    >
      <a-radio-button value="ALL">全部</a-radio-button>
      <a-radio-button value="A">A区</a-radio-button>
      <a-radio-button value="B">B区</a-radio-button>
    </a-radio-group>
    <div v-if="showStockOnlyToggle" style="margin-bottom: 12px;">
      <a-checkbox v-model="onlyWithStock">
        仅显示有库存的库位
      </a-checkbox>
    </div>
    <a-input
      v-model="keyword"
      allow-clear
      placeholder="输入库位编码或名称筛选"
      style="margin-bottom: 12px;"
    >
      <a-icon slot="prefix" type="search" />
    </a-input>
    <div v-if="allowClear" style="margin-bottom: 8px;">
      <a-button type="link" size="small" style="padding-left: 0;" @click="handleClearPick">
        不指定库位（审核时自动分配空闲库位）
      </a-button>
    </div>
    <a-table
      :columns="columns"
      :data-source="filteredRows"
      row-key="locationCode"
      :pagination="{ pageSize: 20, size: 'small', showTotal: (t) => `共 ${t} 条` }"
      :custom-row="customRow"
      :row-class-name="rowClassName"
      size="small"
      :scroll="{ y: 320 }"
    />
    <div style="text-align: right; margin-top: 12px;">
      <a-button @click="handleClose">关闭</a-button>
    </div>
  </a-modal>
</template>

<script>
function locationAreaKey (item) {
  if (!item) return ''
  const raw = (item.area != null ? String(item.area) : '').trim().toUpperCase()
  if (raw.startsWith('A')) return 'A'
  if (raw.startsWith('B')) return 'B'
  const code = (item.locationCode != null ? String(item.locationCode) : '')
    .trim()
    .toUpperCase()
  if (code.startsWith('A-')) return 'A'
  if (code.startsWith('B-')) return 'B'
  return ''
}

export default {
  name: 'WcsLocationSelectModal',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    /** 完整库位列表（与下拉数据源一致） */
    locationList: {
      type: Array,
      default: () => []
    },
    /** 是否允许「不指定」，用于其它入库等选填场景 */
    allowClear: {
      type: Boolean,
      default: false
    },
    /** 当前已选库位编码，用于行高亮 */
    selectedCode: {
      type: String,
      default: ''
    },
    /** 出库等场景：显示「仅显示有库存的库位」，打开弹窗时默认勾选 */
    showStockOnlyToggle: {
      type: Boolean,
      default: false
    }
  },
  data () {
    return {
      areaFilter: 'ALL',
      keyword: '',
      onlyWithStock: true,
      columns: [
        { title: '库位编码', dataIndex: 'locationCode', width: 120, ellipsis: true },
        { title: '库位名称', dataIndex: 'locationName', ellipsis: true },
        {
          title: '库区',
          width: 72,
          customRender: (text, row) => {
            const k = locationAreaKey(row)
            if (k === 'A') return 'A区'
            if (k === 'B') return 'B区'
            return '—'
          }
        }
      ]
    }
  },
  computed: {
    filteredRows () {
      const list = Array.isArray(this.locationList) ? this.locationList : []
      let rows = list
      if (this.areaFilter !== 'ALL') {
        rows = rows.filter((item) => locationAreaKey(item) === this.areaFilter)
      }
      const q = (this.keyword || '').trim().toLowerCase()
      if (q) {
        rows = rows.filter((item) => {
          const hay = `${item.locationCode || ''} ${item.locationName || ''}`.toLowerCase()
          return hay.indexOf(q) >= 0
        })
      }
      if (this.showStockOnlyToggle && this.onlyWithStock) {
        const sel = (this.selectedCode || '').trim()
        rows = rows.filter((item) => {
          if (sel && item.locationCode === sel) return true
          return item.hasInventory === true
        })
      }
      return rows
    }
  },
  watch: {
    visible (v) {
      if (v) {
        this.keyword = ''
        if (this.showStockOnlyToggle) {
          this.onlyWithStock = true
        }
        const code = this.selectedCode || ''
        if (code) {
          const row = this.locationList.find((i) => i.locationCode === code)
          const k = locationAreaKey(row || { locationCode: code })
          this.areaFilter = k || 'ALL'
        } else {
          this.areaFilter = 'ALL'
        }
      }
    }
  },
  methods: {
    rowClassName (record) {
      const classes = ['wcs-location-select-modal-row']
      if (this.selectedCode && record.locationCode === this.selectedCode) {
        classes.push('wcs-location-select-modal-row--selected')
      }
      return classes.join(' ')
    },
    customRow (record) {
      return {
        on: {
          click: () => this.onRowPick(record)
        }
      }
    },
    onRowPick (record) {
      this.$emit('pick', record)
    },
    handleClearPick () {
      this.$emit('clear')
      this.handleClose()
    },
    handleClose () {
      this.$emit('cancel')
    }
  }
}
</script>

<style>
.wcs-location-select-modal-row {
  cursor: pointer;
}
.wcs-location-select-modal-row:hover > td {
  background: #fafafa !important;
}
.ant-table-tbody > tr.wcs-location-select-modal-row--selected > td {
  background: #e6f7ff !important;
}
</style>
