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
      :scroll="{ x: 3000 }"
      :pagination="{
        pageSizeOptions: ['10', '50', '100', '200', '500'],
        showSizeChanger: true,
        pageSize: 10,
        showTotal: (total) => `共 ${total} 条`
      }"
    >
      <span slot="flowType" slot-scope="text">
        <a-tag :color="text === '入库' ? 'green' : 'orange'">{{ text || '—' }}</a-tag>
      </span>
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

export default {
  components: {
    STable
  },

  data () {
    return {
      visible: false,
      materialId: null,
      materialLabel: '',
      columns: [
        {
          title: '时间',
          dataIndex: 'createdTime',
          width: 170,
          scopedSlots: { customRender: 'createdTime' }
        },
        {
          title: '任务号',
          dataIndex: 'taskId',
          width: 140,
          ellipsis: true
        },
        {
          title: '任务类型',
          dataIndex: 'taskType',
          width: 88
        },
        {
          title: '方向',
          dataIndex: 'flowType',
          width: 80,
          scopedSlots: { customRender: 'flowType' }
        },
        {
          title: '物理动作',
          dataIndex: 'operType',
          width: 88
        },
        {
          title: '状态',
          dataIndex: 'flowStatus',
          width: 80
        },
        {
          title: '业务',
          dataIndex: 'bizCategory',
          width: 110
        },
        {
          title: '动作',
          dataIndex: 'bizOperation',
          width: 80
        },
        {
          title: '单号',
          dataIndex: 'orderNo',
          width: 180
        },
        {
          title: 'SKU',
          dataIndex: 'sku',
          width: 120
        },
        {
          title: '库位类型',
          dataIndex: 'locationTypeCode',
          width: 96
        },
        {
          title: '物料编码',
          dataIndex: 'materialCode',
          width: 120
        },
        {
          title: '物料名称',
          dataIndex: 'materialName',
          ellipsis: true
        },
        {
          title: '库位编码',
          dataIndex: 'locationCode',
          width: 120
        },
        {
          title: '库位名称',
          dataIndex: 'locationName',
          ellipsis: true
        },
        {
          title: '数量',
          dataIndex: 'quantity',
          width: 100,
          scopedSlots: { customRender: 'quantity' }
        },
        {
          title: '单位',
          dataIndex: 'unit',
          width: 70
        },
        {
          title: '批次',
          dataIndex: 'batchNo',
          width: 120
        },
        {
          title: '条码',
          dataIndex: 'barcode',
          width: 120
        },
        {
          title: '设备',
          dataIndex: 'deviceId',
          width: 100,
          ellipsis: true
        },
        {
          title: '操作人',
          dataIndex: 'operatorName',
          width: 100
        },
        {
          title: '备注',
          dataIndex: 'remark',
          ellipsis: true
        }
      ],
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
