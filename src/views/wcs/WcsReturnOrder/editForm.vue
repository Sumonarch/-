<template>
  <div>
    <a-modal
      :title="isAdd ? '新增退货单' : '编辑退货单'"
      width="800px"
      :visible="modalVisible"
      :confirmLoading="confirmLoading"
      @ok="handleSubmit"
      @cancel="handleCancel"
    >
      <a-spin :spinning="confirmLoading">
        <a-form :form="form" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
          <a-form-item style="display: none">
            <a-input v-decorator="['id']" />
          </a-form-item>

          <a-form-item label="退货单号">
            <a-input
              placeholder="自动生成"
              v-decorator="['returnOrderNo']"
              disabled
            />
          </a-form-item>

          <a-form-item label="出库单号">
            <a-input
              placeholder="请输入出库单号"
              v-decorator="['outboundOrderNo']"
            />
          </a-form-item>

          <a-form-item label="退货类型">
            <a-select
              placeholder="请选择退货类型"
              v-decorator="['returnType']"
            >
              <a-select-option value="质量问题">质量问题</a-select-option>
              <a-select-option value="订单取消">订单取消</a-select-option>
              <a-select-option value="其他">其他</a-select-option>
            </a-select>
          </a-form-item>

          <a-form-item label="退货日期">
            <a-date-picker
              v-decorator="['returnDate']"
              style="width: 100%"
              placeholder="请选择退货日期"
            />
          </a-form-item>

          <a-form-item label="物料明细" :label-col="{ span: 3 }" :wrapper-col="{ span: 20 }">
            <div style="margin-bottom: 16px;">
              <a-button type="primary" @click="showMaterialSelectModal">
                <a-icon type="plus" /> 新增物料
              </a-button>
            </div>
            <a-table
              :columns="materialColumns"
              :data-source="materialListData"
              rowKey="key"
              :pagination="false"
              size="small"
            >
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
                  :min="1"
                />
              </template>
              <template slot="locationCode" slot-scope="text, record">
                <a-input
                  placeholder="请输入库位"
                  v-model="record.locationCode"
                />
              </template>
              <template slot="action" slot-scope="text, record, index">
                <a @click="removeMaterialRow(index)">删除</a>
              </template>
            </a-table>
          </a-form-item>

          <a-form-item label="退货原因" :label-col="{ span: 3 }" :wrapper-col="{ span: 20 }">
            <a-textarea
              placeholder="请输入退货原因"
              v-decorator="['returnReason']"
              :rows="3"
            />
          </a-form-item>

          <a-form-item label="备注" :label-col="{ span: 3 }" :wrapper-col="{ span: 20 }">
            <a-textarea
              placeholder="请输入备注"
              v-decorator="['remark']"
              :rows="3"
            />
          </a-form-item>
        </a-form>
      </a-spin>
    </a-modal>
    <material-select-modal
      :visible="materialSelectVisible"
      :aggregate-stock="true"
      @ok="handleMaterialSelectConfirm"
      @cancel="handleMaterialSelectCancel"
    />
  </div>
</template>

<script>
import { wcsReturnOrderAdd, wcsReturnOrderEdit } from '@/api/modular/wcs/WcsReturnOrder'
import MaterialSelectModal from '../WcsMaterial/selectModal.vue'

export default {
  name: 'editForm',
  components: {
    MaterialSelectModal
  },
  data() {
    return {
      modalVisible: false,
      isAdd: true,
      confirmLoading: false,
      form: this.$form.createForm(this),
      materialSelectVisible: false,
      materialListData: [],
      materialColumns: [
        {
          title: '序号',
          customRender: (text, record, index) => index + 1,
          width: 60
        },
        {
          title: '物料编码',
          dataIndex: 'materialCode',
          scopedSlots: { customRender: 'materialCode' },
          width: 140
        },
        {
          title: '物料名称',
          dataIndex: 'materialName',
          scopedSlots: { customRender: 'materialName' },
          width: 200
        },
        {
          title: '规格',
          dataIndex: 'specification',
          scopedSlots: { customRender: 'specification' },
          width: 140
        },
        {
          title: '单位',
          dataIndex: 'unit',
          scopedSlots: { customRender: 'unit' },
          width: 80
        },
        {
          title: '数量',
          dataIndex: 'quantity',
          scopedSlots: { customRender: 'quantity' },
          width: 120
        },
        {
          title: '库位编码',
          dataIndex: 'locationCode',
          scopedSlots: { customRender: 'locationCode' },
          width: 140
        },
        {
          title: '操作',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' },
          width: 80
        }
      ]
    }
  },
  methods: {
    add() {
      this.isAdd = true
      this.modalVisible = true
      this.form.resetFields()
      this.materialListData = []
      const today = new Date()
      this.form.setFieldsValue({
        returnDate: today,
        returnType: '其他'
      })
    },
    edit(record) {
      this.isAdd = false
      this.modalVisible = true
      setTimeout(() => {
        this.form.setFieldsValue({
          id: record.id,
          returnOrderNo: record.returnOrderNo,
          outboundOrderNo: record.outboundOrderNo,
          returnType: record.returnType,
          returnDate: record.returnDate ? new Date(record.returnDate) : null,
          returnReason: record.returnReason,
          remark: record.remark
        })
        if (record.details && record.details.length > 0) {
          this.materialListData = record.details.map((d, index) => ({
            key: `m-${d.id}-${index}`,
            materialId: d.materialId,
            materialCode: d.materialCode,
            materialName: d.materialName,
            specification: d.specification,
            unit: d.unit,
            quantity: d.quantity,
            locationCode: d.locationCode,
            locationId: d.locationId,
            batchNo: d.batchNo
          }))
        } else {
          this.materialListData = []
        }
      }, 100)
    },
    showMaterialSelectModal() {
      this.materialSelectVisible = true
    },
    handleMaterialSelectConfirm(selectedMaterials) {
      selectedMaterials.forEach(material => {
        const existingIndex = this.materialListData.findIndex(item => item.materialId === material.id)
        if (existingIndex === -1) {
          this.materialListData.push({
            key: Date.now() + Math.random(),
            materialId: material.id,
            materialCode: material.materialCode,
            materialName: material.materialName,
            specification: material.specification,
            unit: material.unit,
            quantity: 1,
            locationCode: '',
            locationId: null,
            batchNo: ''
          })
        }
      })
      this.materialSelectVisible = false
    },
    handleMaterialSelectCancel() {
      this.materialSelectVisible = false
    },
    removeMaterialRow(index) {
      this.materialListData.splice(index, 1)
    },
    handleSubmit() {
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
            this.$message.error('每条物料的数量必须大于 0')
            this.confirmLoading = false
            return
          }
          const totalQuantity = this.materialListData.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
          const submitData = {
            id: values.id,
            returnOrderNo: values.returnOrderNo,
            outboundOrderNo: values.outboundOrderNo,
            returnType: values.returnType,
            returnDate: values.returnDate ? values.returnDate.format('YYYY-MM-DD') : null,
            returnReason: values.returnReason,
            totalQuantity: totalQuantity,
            remark: values.remark,
            details: this.materialListData.map(item => ({
              materialId: item.materialId,
              materialCode: item.materialCode,
              materialName: item.materialName,
              specification: item.specification,
              quantity: item.quantity,
              unit: item.unit,
              locationCode: item.locationCode,
              locationId: item.locationId,
              batchNo: item.batchNo
            }))
          }
          const apiMethod = this.isAdd ? wcsReturnOrderAdd : wcsReturnOrderEdit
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
    handleCancel() {
      this.form.resetFields()
      this.materialListData = []
      this.modalVisible = false
    }
  }
}
</script>
