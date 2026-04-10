<template>
  <div>
    <a-modal
      :title="isAdd ? '新增播种墙入库' : '编辑播种墙入库'"
      width="80%"
      :visible="visible"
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
              label="入库单号"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入入库单号" 
                v-decorator="['orderCode', {
                  rules: [{required: true, message: '请输入入库单号！'}]
                }]" 
                :disabled="true"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item v-show="false">
              <a-input v-decorator="['locationCode']" />
            </a-form-item>
            <a-form-item
              label="库位编码"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
              extra="选填；同一入库单所有明细共用此库位。不选则在保存/审核时按首行物料规则自动分配一个库位并写入全部明细"
            >
              <a-input-group compact>
                <a-input
                  read-only
                  :value="locationPickerLabel"
                  placeholder="点击「选择库位」打开列表；不选则审核时自动分配空闲库位"
                  style="width: calc(100% - 96px); cursor: pointer;"
                  @click="openLocationSelectModal"
                />
                <a-button type="primary" icon="environment" style="width: 96px;" @click="openLocationSelectModal">选择库位</a-button>
              </a-input-group>
              <a-button type="link" size="small" style="padding-left: 0; margin-top: 4px;" @click="clearLocationSelection">清空已选库位</a-button>
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="库位名称"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入库位名称" 
                v-decorator="['locationName']" 
                :disabled="true"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="库区"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入库区" 
                v-decorator="['area']" 
                :disabled="true"
              />
            </a-form-item>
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
            <template slot="sowingWallSlot" slot-scope="text, record, index">
              <a-input
                style="width: 100%;"
                placeholder="请输入播种墙槽位"
                v-model="record.sowingWallSlot"
              />
            </template>
            <template slot="unit" slot-scope="text, record">
              <span>{{ record.unit }}</span>
            </template>
            <template slot="quantity" slot-scope="text, record, index">
              <a-input-number
                style="width: 100%;"
                placeholder="请输入数量"
                v-model="record.quantity"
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
          <a-input v-decorator="['inboundTime']" />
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
    
    <!-- 物料选择弹窗 -->
    <material-select-modal
      :visible="materialSelectVisible"
      @ok="handleMaterialSelectConfirm"
      @cancel="handleMaterialSelectCancel"
    />
  </a-modal>
  <location-select-modal
    :visible="locationSelectModalVisible"
    :location-list="locationList"
    :allow-clear="true"
    :selected-code="boundLocationCode"
    @pick="handleLocationPick"
    @clear="handleLocationClearPick"
    @cancel="handleLocationModalCancel"
  />
  </div>
</template>

<script>
import { wcsSowingWallInboundAdd, wcsSowingWallInboundEdit, wcsSowingWallInboundGenerateOrderNo } from '@/api/modular/wcs/WcsSowingWallInbound'
import { wcsMaterialList } from '@/api/modular/wcs/WcsMaterial'
import { wcsLocationList } from '@/api/modular/wcs/WcsLocation'
import MaterialSelectModal from '../WcsMaterial/selectModal'
import locationSelectModal from '@/views/wcs/WcsLocation/locationSelectModal'

export default {
  name: 'editForm',
  components: {
    MaterialSelectModal,
    locationSelectModal
  },
  data() {
    return {
      visible: false,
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
      locationList: [],
      materialSelectVisible: false,
      materialListData: [],
      materialColumns: [
        {
          title: '序号',
          dataIndex: 'key',
          width: 60
        },
        {
          title: '物料编码',
          dataIndex: 'materialCode',
          scopedSlots: { customRender: 'materialCode' }
        },
        {
          title: '物料名称',
          dataIndex: 'materialName',
          scopedSlots: { customRender: 'materialName' }
        },
        {
          title: '规格',
          dataIndex: 'specification',
          scopedSlots: { customRender: 'specification' }
        },
        {
          title: '播种墙槽位',
          dataIndex: 'sowingWallSlot',
          scopedSlots: { customRender: 'sowingWallSlot' }
        },
        {
          title: '单位',
          dataIndex: 'unit',
          scopedSlots: { customRender: 'unit' }
        },
        {
          title: '数量',
          dataIndex: 'quantity',
          scopedSlots: { customRender: 'quantity' }
        },
        {
          title: '操作',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' },
          width: 80
        }
      ],
      locationSelectModalVisible: false,
      locationPickerLabel: '',
      boundLocationCode: ''
    }
  },
  mounted() {
    this.loadLocationList()
  },
  methods: {
    add() {
      this.isAdd = true
      this.visible = true
      this.form.resetFields()
      this.materialListData = []
      this.refreshLocationPickerDisplay()
      // 每次打开弹窗都刷新库位，避免新增库位后下拉不更新
      this.loadLocationList()
      // 生成单号
      this.getOrderNo()
    },
    edit(record) {
      this.isAdd = false
      this.visible = true
      this.form.resetFields()
      this.loadLocationList().then(() => {
        if (record.id) {
          this.form.setFieldsValue({
            id: record.id,
            orderCode: record.orderCode,
            locationCode: record.locationCode,
            locationName: record.locationName,
            remark: record.remark
          })
          if (record.locationCode) {
            this.handleLocationChange(record.locationCode)
          } else {
            this.refreshLocationPickerDisplay()
          }
          this.materialListData = []
          if (record.details && record.details.length > 0) {
            record.details.forEach((detail, index) => {
              this.materialListData.push({
                key: index + 1,
                materialId: detail.materialId,
                materialCode: detail.materialCode,
                materialName: detail.materialName,
                specification: detail.specification,
                sowingWallSlot: detail.sowingWallSlot,
                unit: detail.unit,
                quantity: detail.quantity
              })
            })
          }
        } else {
          this.getOrderNo()
          this.materialListData = []
          this.refreshLocationPickerDisplay()
        }
      })
    },
    loadLocationList() {
      return wcsLocationList().then(res => {
        if (res.success && res.data) {
          this.locationList = res.data
        }
        this.refreshLocationPickerDisplay()
      })
    },
    refreshLocationPickerDisplay() {
      this.$nextTick(() => {
        const code = this.form.getFieldValue('locationCode')
        this.boundLocationCode = code || ''
        if (!code) {
          this.locationPickerLabel = ''
          return
        }
        const loc = this.locationList.find(i => i.locationCode === code)
        this.locationPickerLabel = loc ? `${loc.locationCode} - ${loc.locationName}` : String(code)
      })
    },
    openLocationSelectModal() {
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = true
    },
    handleLocationPick(record) {
      this.form.setFieldsValue({ locationCode: record.locationCode })
      this.handleLocationChange(record.locationCode)
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = false
    },
    handleLocationClearPick() {
      this.form.setFieldsValue({
        locationCode: undefined,
        locationName: '',
        area: ''
      })
      this.handleLocationChange(undefined)
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = false
    },
    handleLocationModalCancel() {
      this.locationSelectModalVisible = false
    },
    clearLocationSelection() {
      this.form.setFieldsValue({
        locationCode: undefined,
        locationName: '',
        area: ''
      })
      this.handleLocationChange(undefined)
      this.refreshLocationPickerDisplay()
    },
    getOrderNo() {
      wcsSowingWallInboundGenerateOrderNo().then(res => {
        if (res.success && res.data) {
          this.form.setFieldsValue({ orderCode: res.data })
        }
      })
    },
    handleLocationChange(value) {
      if (!value) {
        this.form.setFieldsValue({ locationName: '', area: '' })
        this.refreshLocationPickerDisplay()
        return
      }
      const location = this.locationList.find(item => item.locationCode === value)
      if (location) {
        this.form.setFieldsValue({ locationName: location.locationName, area: location.area })
      }
      this.refreshLocationPickerDisplay()
    },
    showMaterialSelectModal() {
      this.materialSelectVisible = true
    },
    handleMaterialSelectCancel() {
      this.materialSelectVisible = false
    },
    handleMaterialSelectConfirm(selectedMaterials) {
      selectedMaterials.forEach(material => {
        const existingIndex = this.materialListData.findIndex(item => item.materialId === material.id)
        if (existingIndex === -1) {
          this.materialListData.push({
            key: this.materialListData.length + 1,
            materialId: material.id,
            materialCode: material.materialCode,
            materialName: material.materialName,
            specification: material.specification,
            unit: material.unit,
            quantity: 1,
            sowingWallSlot: ''
          })
        }
      })
      this.materialSelectVisible = false
    },
    removeMaterialRow(index) {
      this.materialListData.splice(index, 1)
      // 更新序号
      this.materialListData.forEach((item, i) => {
        item.key = i + 1
      })
    },
    handleQuantityChange(value, index) {
      this.materialListData[index].quantity = value
    },
    handleSubmit() {
      this.form.validateFields((err, values) => {
        if (!err) {
          this.confirmLoading = true
          const loc = values.locationCode
            ? this.locationList.find(l => l.locationCode === values.locationCode)
            : null
          const details = this.materialListData.map(item => ({
            materialId: item.materialId,
            materialCode: item.materialCode,
            materialName: item.materialName,
            specification: item.specification,
            locationId: loc ? loc.id : null,
            locationCode: loc ? values.locationCode : null,
            locationName: loc ? values.locationName : null,
            sowingWallSlot: item.sowingWallSlot,
            quantity: item.quantity,
            unit: item.unit,
            batchNo: '',
            remark: ''
          }))
          const totalQuantity = this.materialListData.reduce((sum, item) => sum + (item.quantity || 0), 0)
          const submitData = {
            id: values.id,
            orderNo: values.orderCode,
            inboundType: '播种墙入库',
            supplier: '',
            inboundDate: new Date().toISOString(),
            status: '0',
            totalQuantity: totalQuantity,
            description: '',
            remark: values.remark,
            details: details
          }
          const request = values.id ? wcsSowingWallInboundEdit : wcsSowingWallInboundAdd
          request(submitData).then((res) => {
            this.confirmLoading = false
            if (res.success) {
              this.$message.success(values.id ? '编辑成功' : '新增成功')
              this.$emit('ok')
              this.handleCancel()
            } else {
              this.$message.error((values.id ? '编辑失败' : '新增失败') + '：' + res.message)
            }
          }).catch((err) => {
            this.confirmLoading = false
            this.$message.error((values.id ? '编辑错误' : '新增错误') + '：' + err.message)
          })
        }
      })
    },
    handleCancel() {
      this.form.resetFields()
      this.materialListData = []
      this.refreshLocationPickerDisplay()
      this.visible = false
      this.$emit('cancel')
    }
  }
}
</script>