<template>
  <a-modal
    title="选择物料"
    width="80%"
    :visible="visible"
    @ok="handleOk"
    @cancel="handleCancel"
  >
    <a-table
      :columns="tableColumns"
      :data-source="materialList"
      rowKey="materialCode"
      :row-selection="{ selectedRowKeys: selectedRowKeys, onChange: handleSelectChange }"
      :pagination="{ pageSize: 20 }"
    >
    </a-table>
  </a-modal>
</template>

<script>
import { wcsMaterialList } from '@/api/modular/wcs/WcsMaterial'
import { wcsInventoryPage, wcsInventoryMaterialStockTotals } from '@/api/modular/wcs/WcsInventory'

export default {
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    /** 有值时加载该库位库存并在表中显示库存数量（如其它出库、播种墙出库选库位后选物料） */
    locationId: {
      type: String,
      default: null
    },
    /** 与 locationId 配套，表格「库位」列展示文案（如 编码 - 名称） */
    locationText: {
      type: String,
      default: ''
    },
    /** true：不按库位过滤，展示各物料全库剩余库存合计（其它出库） */
    aggregateStock: {
      type: Boolean,
      default: false
    }
  },
  data () {
    return {
      materialList: [],
      selectedRowKeys: [],
      baseColumns: [
        {
          title: '物料编码',
          dataIndex: 'materialCode'
        },
        {
          title: '物料名称',
          dataIndex: 'materialName'
        },
        {
          title: '规格',
          dataIndex: 'specification'
        },
        {
          title: '单位',
          dataIndex: 'unit'
        }
      ]
    }
  },
  computed: {
    tableColumns () {
      if (this.aggregateStock) {
        return [
          ...this.baseColumns,
          {
            title: '剩余库存',
            dataIndex: 'locationStockQty',
            width: 120,
            customRender: (text) => (text === undefined || text === null ? '0' : text)
          }
        ]
      }
      if (!this.locationId) {
        return this.baseColumns
      }
      return [
        ...this.baseColumns,
        {
          title: '库位',
          key: 'locationDisplay',
          width: 180,
          customRender: () => (this.locationText && String(this.locationText).trim() ? this.locationText : '—')
        },
        {
          title: '库存数量',
          dataIndex: 'locationStockQty',
          width: 120,
          customRender: (text) => (text === undefined || text === null ? '—' : text)
        }
      ]
    }
  },
  watch: {
    visible: {
      handler (newVal) {
        if (newVal) {
          this.getMaterialList()
          this.selectedRowKeys = []
        }
      },
      immediate: true
    },
    locationId () {
      if (this.visible) {
        this.getMaterialList()
      }
    },
    aggregateStock () {
      if (this.visible) {
        this.getMaterialList()
      }
    }
  },
  methods: {
    async getMaterialList () {
      const matRes = await wcsMaterialList()
      if (!matRes.success || !matRes.data) {
        this.materialList = []
        return
      }
      const materials = matRes.data
      let invByMaterial = new Map()
      if (this.aggregateStock) {
        try {
          const invRes = await wcsInventoryMaterialStockTotals()
          const obj = invRes.data && typeof invRes.data === 'object' ? invRes.data : {}
          Object.keys(obj).forEach((k) => {
            invByMaterial.set(String(k), Number(obj[k]) || 0)
          })
        } catch (e) {
          invByMaterial = new Map()
        }
      } else if (this.locationId) {
        try {
          const invRes = await wcsInventoryPage({
            locationId: this.locationId,
            pageNo: 1,
            pageSize: 9999
          })
          const rows = (invRes.data && invRes.data.rows) ? invRes.data.rows : []
          rows.forEach((row) => {
            const mid = row.materialId != null ? String(row.materialId) : ''
            if (!mid) return
            const q = Number(row.quantity) || 0
            invByMaterial.set(mid, (invByMaterial.get(mid) || 0) + q)
          })
        } catch (e) {
          invByMaterial = new Map()
        }
      }
      this.materialList = materials.map((m) => {
        const mid = m.id != null ? String(m.id) : ''
        let locationStockQty
        if (this.aggregateStock) {
          locationStockQty = invByMaterial.has(mid) ? invByMaterial.get(mid) : 0
        } else if (this.locationId) {
          locationStockQty = invByMaterial.has(mid) ? invByMaterial.get(mid) : 0
        } else {
          locationStockQty = undefined
        }
        return { ...m, locationStockQty }
      })
    },

    handleSelectChange (selectedRowKeys) {
      this.selectedRowKeys = selectedRowKeys
    },

    handleOk () {
      if (this.selectedRowKeys.length === 0) {
        this.$message.warning('请至少选择一条物料')
        return
      }
      
      // 查找选中的物料信息
      const selectedMaterials = this.materialList.filter(item => 
        this.selectedRowKeys.includes(item.materialCode)
      )
      
      // 触发确认事件，返回选中的物料
      this.$emit('ok', selectedMaterials)
      
      // 重置选择
      this.selectedRowKeys = []
    },

    handleCancel () {
      this.selectedRowKeys = []
      this.$emit('cancel')
    }
  }
}
</script>