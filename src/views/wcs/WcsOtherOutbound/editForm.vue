<template>
  <div>
  <a-modal
    :title="isAdd ? '新增其它出库' : '编辑其它出库'"
    width="80%"
    :visible="modalVisible"
    :confirmLoading="confirmLoading"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-spin :spinning="confirmLoading">
      <a-form :form="form">
        <a-form-item style="display: none;">
          <a-input v-decorator="['id']" />
        </a-form-item>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="出库单号"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入出库单号"
                v-decorator="['orderCode', {
                  rules: [{required: true, message: '请输入出库单号！'}]
                }]"
                :disabled="true"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-alert
              type="info"
              show-icon
              message="保存时按库存自动分配库位"
              description="填写物料与出库总数即可；系统将按库位编码顺序与双伸位规则拆成多条明细，审核后堆垛机按明细逐库位出库。"
            />
          </a-col>
        </a-row>

        <a-form-item
          label="物料明细"
          :labelCol="{ xs: { span: 24 }, sm: { span: 3 } }"
          :wrapperCol="{ xs: { span: 24 }, sm: { span: 20 } }"
        >
          <div style="margin-bottom: 16px;">
            <a-button type="primary" @click="showMaterialSelectModal">
              <a-icon type="plus" /> 新增物料
            </a-button>
          </div>
          <a-table :columns="materialColumns" :data-source="materialListData" rowKey="key" :pagination="false">
            <template slot="materialCode" slot-scope="text, record">
              <span>{{ record.materialCode }}</span>
            </template>
            <template slot="materialName" slot-scope="text, record">
              <span>{{ record.materialName }}</span>
            </template>
            <template slot="specification" slot-scope="text, record">
              <span>{{ record.specification }}</span>
            </template>
            <template slot="unit" slot-scope="text, record">
              <span>{{ record.unit }}</span>
            </template>
            <template slot="quantity" slot-scope="text, record, index">
              <a-input-number
                style="width: 100%;"
                placeholder="请输入数量"
                v-model="record.quantity"
                :min="0"
                @change="(value) => handleQuantityChange(value, index)"
              />
            </template>
            <template slot="action" slot-scope="text, record, index">
              <a @click="removeMaterialRow(index)">删除</a>
            </template>
          </a-table>
        </a-form-item>

        <a-form-item style="display: none;">
          <a-input v-decorator="['status', { initialValue: '0' }]" />
        </a-form-item>
        <a-form-item style="display: none;">
          <a-input v-decorator="['operator']" />
        </a-form-item>
        <a-form-item style="display: none;">
          <a-input v-decorator="['outboundTime']" />
        </a-form-item>

        <a-row :gutter="16">
          <a-col :span="24">
            <a-form-item
              label="备注"
              :labelCol="{ xs: { span: 24 }, sm: { span: 3 } }"
              :wrapperCol="{ xs: { span: 24 }, sm: { span: 20 } }"
              has-feedback
            >
              <a-textarea
                placeholder="请输入备注"
                v-decorator="['remark']"
                :rows="4"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-spin>

    <material-select-modal
      :visible="materialSelectVisible"
      :aggregate-stock="true"
      @ok="handleMaterialSelectConfirm"
      @cancel="handleMaterialSelectCancel"
    />
  </a-modal>
  </div>
</template>

<script>
import { wcsOtherOutboundAdd, wcsOtherOutboundEdit, wcsOtherOutboundGenerateOrderNo } from '@/api/modular/wcs/WcsOtherOutbound'
import { wcsInventoryMaterialStockTotals } from '@/api/modular/wcs/WcsInventory'
import MaterialSelectModal from '../WcsMaterial/selectModal'

export default {
  name: 'editForm',
  components: {
    MaterialSelectModal
  },
  data () {
    return {
      modalVisible: false,
      isAdd: true,
      confirmLoading: false,
      form: this.$form.createForm(this),
      labelCol: {
        xs: { span: 24 },
        sm: { span: 6 }
      },
      wrapperCol: {
        xs: { span: 24 },
        sm: { span: 16 }
      },
      materialSelectVisible: false,
      materialListData: [],
      materialColumns: [
        {
          title: '序号',
          customRender: (text, record, index) => index + 1
        },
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
        },
        {
          title: '剩余库存',
          dataIndex: 'totalStockQty',
          width: 110,
          customRender: (text) => (text === undefined || text === null ? '—' : text)
        },
        {
          title: '出库数量',
          dataIndex: 'quantity',
          scopedSlots: { customRender: 'quantity' }
        },
        {
          title: '操作',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        }
      ]
    }
  },
  methods: {
    add () {
      this.isAdd = true
      this.modalVisible = true
      this.form.resetFields()
      this.materialListData = []
      wcsOtherOutboundGenerateOrderNo().then((res) => {
        if (res.success) {
          this.form.setFieldsValue({
            orderCode: res.data
          })
        }
      })
    },

    edit (record) {
      this.isAdd = false
      this.modalVisible = true

      setTimeout(() => {
        this.form.setFieldsValue({
          id: record.id,
          orderCode: record.orderCode,
          status: record.status,
          operator: record.operator,
          outboundTime: record.outboundTime,
          remark: record.remark
        })

        if (record.details && record.details.length > 0) {
          this.materialListData = this.mergeDetailsByMaterial(record.details)
          this.applyTotalStockToMaterialRows()
        } else {
          this.materialListData = []
        }
      }, 100)
    },

    mergeDetailsByMaterial (details) {
      const map = new Map()
      details.forEach((d, index) => {
        const mid = d.materialId != null ? String(d.materialId) : ''
        if (!mid) return
        if (!map.has(mid)) {
          map.set(mid, {
            key: `m-${mid}-${index}`,
            materialId: d.materialId,
            materialCode: d.materialCode,
            materialName: d.materialName,
            specification: d.specification,
            unit: d.unit,
            quantity: 0,
            totalStockQty: undefined
          })
        }
        const row = map.get(mid)
        row.quantity = (Number(row.quantity) || 0) + (Number(d.quantity) || 0)
      })
      return Array.from(map.values())
    },

    async applyTotalStockToMaterialRows () {
      if (this.materialListData.length === 0) {
        return
      }
      try {
        const res = await wcsInventoryMaterialStockTotals()
        const obj = res.success && res.data && typeof res.data === 'object' ? res.data : {}
        this.materialListData = this.materialListData.map((item) => {
          const mid = item.materialId != null ? String(item.materialId) : ''
          const q = mid && Object.prototype.hasOwnProperty.call(obj, mid) ? Number(obj[mid]) : 0
          return {
            ...item,
            totalStockQty: Number.isFinite(q) ? q : 0
          }
        })
      } catch (e) {
        this.materialListData = this.materialListData.map((item) => ({
          ...item,
          totalStockQty: undefined
        }))
      }
    },

    showMaterialSelectModal () {
      this.materialSelectVisible = true
    },

    handleMaterialSelectConfirm (selectedMaterials) {
      selectedMaterials.forEach(material => {
        const existingIndex = this.materialListData.findIndex(item => item.materialCode === material.materialCode)
        if (existingIndex === -1) {
          this.materialListData.push({
            key: Date.now() + Math.random(),
            materialId: material.id,
            materialCode: material.materialCode,
            materialName: material.materialName,
            specification: material.specification,
            unit: material.unit,
            quantity: 0,
            totalStockQty: material.locationStockQty != null ? material.locationStockQty : undefined
          })
        }
      })
      this.materialSelectVisible = false
      this.applyTotalStockToMaterialRows()
    },

    handleMaterialSelectCancel () {
      this.materialSelectVisible = false
    },

    removeMaterialRow (index) {
      this.materialListData.splice(index, 1)
    },

    handleQuantityChange (value, index) {
      if (this.materialListData[index]) {
        this.materialListData[index] = {
          ...this.materialListData[index],
          quantity: value
        }
      }
    },

    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          if (this.materialListData.length === 0) {
            this.$message.error('请至少添加一条物料明细')
            this.confirmLoading = false
            return
          }

          const badQty = this.materialListData.some(item => !item.quantity || Number(item.quantity) <= 0)
          if (badQty) {
            this.$message.error('每条物料的出库数量必须大于 0')
            this.confirmLoading = false
            return
          }

          const totalQuantity = this.materialListData.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)

          const submitData = {
            id: values.id,
            orderNo: values.orderCode,
            outboundType: '其它出库',
            customer: '',
            outboundDate: new Date().toISOString(),
            status: '0',
            totalQuantity: totalQuantity,
            description: '',
            remark: values.remark,
            details: this.materialListData.map(item => ({
              materialId: item.materialId,
              materialCode: item.materialCode,
              materialName: item.materialName,
              specification: item.specification,
              quantity: item.quantity,
              unit: item.unit,
              batchNo: '',
              remark: ''
            }))
          }

          const apiMethod = this.isAdd ? wcsOtherOutboundAdd : wcsOtherOutboundEdit
          apiMethod(submitData).then((res) => {
            if (res.success) {
              this.$message.success(this.isAdd ? '新增成功' : '编辑成功')
              this.modalVisible = false
              this.$emit('ok')
              this.form.resetFields()
              this.materialListData = []
            } else {
              this.$message.error((this.isAdd ? '新增失败：' : '编辑失败：') + res.message)
            }
          }).catch((err) => {
            this.$message.error('操作失败：' + err.message)
          }).finally(() => {
            this.confirmLoading = false
          })
        } else {
          this.confirmLoading = false
        }
      })
    },

    handleCancel () {
      this.form.resetFields()
      this.materialListData = []
      this.modalVisible = false
    }
  }
}
</script>
