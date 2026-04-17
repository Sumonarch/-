<template>
  <a-modal
    :title="modalTitle"
    width="960px"
    :visible="visible"
    :footer="null"
    destroyOnClose
    @cancel="handleCancel"
  >
    <s-table
      v-if="visible && locationId"
      ref="table"
      :columns="columns"
      :data="loadData"
      :rowKey="(record) => record.id"
      :pagination="{
        pageSizeOptions: ['10', '20', '50', '100', '200'],
        showSizeChanger: true,
        pageSize: 20,
        showTotal: (total) => `共 ${total} 条`
      }"
    />
  </a-modal>
</template>

<script>
import { STable } from '@/components'
import { wcsInventoryPage } from '@/api/modular/wcs/WcsInventory'

export default {
  components: {
    STable
  },

  data () {
    return {
      visible: false,
      locationId: null,
      locationLabel: '',
      columns: [
        { title: '物料编码', dataIndex: 'materialCode' },
        { title: '物料名称', dataIndex: 'materialName' },
        { title: '规格', dataIndex: 'specification' },
        { title: '单位', dataIndex: 'unit', width: 72 },
        { title: '库存数量', dataIndex: 'quantity', width: 100 },
        { title: '批次号', dataIndex: 'batchNo' },
        { title: '状态', dataIndex: 'status', width: 88 }
      ],
      loadData: (parameter) => {
        return wcsInventoryPage(
          Object.assign({}, parameter, { locationId: this.locationId })
        ).then((res) => res.data)
      }
    }
  },

  computed: {
    modalTitle () {
      const label = this.locationLabel || '—'
      return `存放物料 — ${label}`
    }
  },

  methods: {
    show (record) {
      if (!record || !record.id) {
        this.$message.warning('无法打开：缺少库位信息')
        return
      }
      this.locationId = record.id
      this.locationLabel = record.locationCode || record.locationName || ''
      this.visible = true
    },

    handleCancel () {
      this.visible = false
      this.locationId = null
      this.locationLabel = ''
    }
  }
}
</script>
