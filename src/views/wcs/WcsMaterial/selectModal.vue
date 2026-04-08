<template>
  <a-modal
    title="选择物料"
    width="80%"
    :visible="visible"
    @ok="handleOk"
    @cancel="handleCancel"
  >
    <a-table
      :columns="columns"
      :data-source="materialList"
      rowKey="materialCode"
      :row-selection="{ selectedRowKeys: selectedRowKeys, onChange: handleSelectChange }"
      :pagination="{ pageSize: 10 }"
    >
    </a-table>
  </a-modal>
</template>

<script>
import { wcsMaterialList } from '@/api/modular/wcs/WcsMaterial'

export default {
  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },
  data () {
    return {
      materialList: [],
      selectedRowKeys: [],
      columns: [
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
  watch: {
    visible: {
      handler (newVal) {
        if (newVal) {
          this.getMaterialList()
          this.selectedRowKeys = []
        }
      },
      immediate: true
    }
  },
  methods: {
    getMaterialList () {
      wcsMaterialList().then((res) => {
        if (res.success) {
          this.materialList = res.data
        }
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