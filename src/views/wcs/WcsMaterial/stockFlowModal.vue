<template>
  <a-modal
    :title="modalTitle"
    width="1200px"
    :visible="visible"
    :footer="null"
    destroyOnClose
    @cancel="handleCancel"
  >
    <s-table
      v-if="visible && materialId"
      ref="table"
      :columns="columns"
      :data="loadData"
      :rowKey="(record) => record.id"
      :scroll="{ x: 1400 }"
      :pagination="{
        pageSizeOptions: ['10', '20', '50', '100', '200', '500'],
        showSizeChanger: true,
        pageSize: 20,
        showTotal: (total) => `共 ${total} 条`
      }"
    >
      <span slot="createdTime" slot-scope="text">
        {{ formatTime(text) }}
      </span>
      <span slot="quantity" slot-scope="text, record">
        {{ formatQuantityDisplay(text, record) }}
      </span>
    </s-table>
  </a-modal>
</template>

<script>
import { STable } from '@/components'
import { wcsMaterialStockFlowPage } from '@/api/modular/wcs/WcsMaterialStockFlow'
import { getWcsMaterialStockFlowTableColumns } from '@/views/wcs/wcsMaterialStockFlowTableColumns'

export default {
  components: {
    STable
  },

  data () {
    return {
      visible: false,
      materialId: null,
      materialLabel: '',
      columns: getWcsMaterialStockFlowTableColumns(),
      loadData: (parameter) => {
        return wcsMaterialStockFlowPage(
          Object.assign({}, parameter, { id: this.materialId })
        ).then((res) => {
          const page = res && res.data
          if (!page) {
            return { rows: [], totalRows: 0, pageNo: parameter.pageNo || 1, totalPage: 0 }
          }
          return page
        })
      }
    }
  },

  computed: {
    modalTitle () {
      const label = this.materialLabel || '—'
      return `物料库存流水 — ${label}`
    }
  },

  methods: {
    show (record) {
      if (!record || !record.id) {
        this.$message.warning('无法打开：缺少物料信息')
        return
      }
      this.materialId = record.id
      this.materialLabel = record.materialName || record.materialCode || ''
      this.visible = true
    },

    handleCancel () {
      this.visible = false
      this.materialId = null
      this.materialLabel = ''
    },

    formatTime (time) {
      if (!time) return '—'
      const d = new Date(time)
      if (Number.isNaN(d.getTime())) return ''
      return d.toLocaleString('zh-CN', { hour12: false })
    },

    formatQuantityDisplay (qty, record) {
      if (qty === null || qty === undefined || qty === '') return '—'
      const str = String(qty).trim()
      if (str === '') return '—'
      const prefix = record && record.flowType === '出库' ? '-' : ''
      return prefix + str
    }
  }
}
</script>
