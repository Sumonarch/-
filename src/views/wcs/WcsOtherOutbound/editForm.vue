<template>
  <div>
  <a-modal
    :title="isAdd ? '新增其它出库' : '编辑其它出库'"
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
            <a-form-item v-show="false">
              <a-input v-decorator="['locationCode', {
                rules: [{required: true, message: '请选择库位编码！'}]
              }]" />
            </a-form-item>
            <a-form-item
              label="库位编码"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input-group compact>
                <a-input
                  read-only
                  :value="locationPickerLabel"
                  placeholder="点击「选择库位」打开列表"
                  style="width: calc(100% - 96px); cursor: pointer;"
                  @click="openLocationSelectModal"
                />
                <a-button type="primary" icon="environment" style="width: 96px;" @click="openLocationSelectModal">选择库位</a-button>
              </a-input-group>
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
    
    <!-- 物料选择弹窗 -->
    <material-select-modal
      :visible="materialSelectVisible"
      :location-id="selectedLocationId == null ? null : String(selectedLocationId)"
      :location-text="locationPickerLabel"
      @ok="handleMaterialSelectConfirm"
      @cancel="handleMaterialSelectCancel"
    />
  </a-modal>
  <location-select-modal
    :visible="locationSelectModalVisible"
    :location-list="locationList"
    :allow-clear="false"
    :selected-code="boundLocationCode"
    @pick="handleLocationPick"
    @cancel="handleLocationModalCancel"
  />
  </div>
</template>

<script>
import { wcsOtherOutboundAdd, wcsOtherOutboundEdit, wcsOtherOutboundGenerateOrderNo } from '@/api/modular/wcs/WcsOtherOutbound'
import { wcsLocationList } from '@/api/modular/wcs/WcsLocation'
import { wcsInventoryPage } from '@/api/modular/wcs/WcsInventory'
import MaterialSelectModal from '../WcsMaterial/selectModal'
import locationSelectModal from '@/views/wcs/WcsLocation/locationSelectModal'

export default {
  name: 'editForm',
  components: {
    MaterialSelectModal,
    locationSelectModal
  },
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    isAdd: {
      type: Boolean,
      default: true
    }
  },
  data() {
    return {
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
      /** 当前表单所选库位 id，用于物料弹窗与明细表展示该库位库存 */
      selectedLocationId: null,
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
          title: '当前库位库存',
          dataIndex: 'locationStockQty',
          width: 110,
          customRender: (text) => (text === undefined || text === null ? '—' : text)
        },
        {
          title: '数量',
          dataIndex: 'quantity',
          scopedSlots: { customRender: 'quantity' }
        },
        {
          title: '操作',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        }
      ],
      locationSelectModalVisible: false,
      locationPickerLabel: '',
      boundLocationCode: ''
    }
  },
  watch: {
    visible: {
      handler(newVal) {
        if (newVal) {
          this.getLocationList()
          if (this.isAdd) {
            this.form.resetFields()
            this.materialListData = []
            this.selectedLocationId = null
            this.refreshLocationPickerDisplay()
            // 生成单号
            wcsOtherOutboundGenerateOrderNo().then((res) => {
              if (res.success) {
                this.form.setFieldsValue({
                  orderCode: res.data
                })
              }
            })
          }
        }
      },
      immediate: true
    }
  },
  methods: {
    add() {
      this.isAdd = true
      this.visible = true
      this.form.resetFields()
      this.materialListData = []
      this.selectedLocationId = null
      this.refreshLocationPickerDisplay()
      // 生成单号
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
      this.visible = true
      
      // 确保库位列表已加载
      this.getLocationList().then(() => {
        setTimeout(() => {
          this.form.setFieldsValue({
            id: record.id,
            orderCode: record.orderCode,
            locationCode: record.locationCode,
            locationName: record.locationName,
            area: record.area,
            status: record.status,
            operator: record.operator,
            outboundTime: record.outboundTime,
            remark: record.remark
          })
          
          // 触发库位变化，确保库位名称和库区正确显示
          if (record.locationCode) {
            this.handleLocationChange(record.locationCode)
          } else {
            this.refreshLocationPickerDisplay()
          }
          
          // 初始化物料明细列表
          if (record.details && record.details.length > 0) {
            this.materialListData = record.details.map((detail, index) => ({
              key: index,
              materialId: detail.materialId,
              materialCode: detail.materialCode,
              materialName: detail.materialName,
              specification: detail.specification,
              unit: detail.unit,
              quantity: detail.quantity
            }))
            this.applyLocationStockToMaterialRows()
          } else {
            this.materialListData = []
          }
        }, 100)
      })
    },

    getLocationList () {
      return new Promise((resolve) => {
        wcsLocationList().then((res) => {
          if (res.success) {
            this.locationList = res.data
          }
          this.refreshLocationPickerDisplay()
          resolve()
        })
      })
    },

    refreshLocationPickerDisplay () {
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

    openLocationSelectModal () {
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = true
    },

    handleLocationPick (record) {
      this.form.setFieldsValue({ locationCode: record.locationCode })
      this.handleLocationChange(record.locationCode)
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = false
    },

    handleLocationModalCancel () {
      this.locationSelectModalVisible = false
    },

    handleLocationChange (locationCode) {
      const location = this.locationList.find(item => item.locationCode === locationCode)
      if (location) {
        this.selectedLocationId = location.id
        this.form.setFieldsValue({
          locationName: location.locationName,
          area: location.area
        })
        this.applyLocationStockToMaterialRows()
      } else {
        this.selectedLocationId = null
        this.form.setFieldsValue({
          locationName: '',
          area: ''
        })
        this.applyLocationStockToMaterialRows()
      }
      this.refreshLocationPickerDisplay()
    },

    async applyLocationStockToMaterialRows () {
      if (!this.selectedLocationId || this.materialListData.length === 0) {
        this.materialListData = this.materialListData.map((item) => ({
          ...item,
          locationStockQty: undefined
        }))
        return
      }
      try {
        const res = await wcsInventoryPage({
          locationId: this.selectedLocationId,
          pageNo: 1,
          pageSize: 9999
        })
        const rows = (res.data && res.data.rows) ? res.data.rows : []
        const map = new Map()
        rows.forEach((r) => {
          const mid = r.materialId != null ? String(r.materialId) : ''
          if (!mid) return
          map.set(mid, (map.get(mid) || 0) + (Number(r.quantity) || 0))
        })
        this.materialListData = this.materialListData.map((item) => {
          const mid = item.materialId != null ? String(item.materialId) : ''
          return {
            ...item,
            locationStockQty: map.has(mid) ? map.get(mid) : 0
          }
        })
      } catch (e) {
        this.materialListData = this.materialListData.map((item) => ({
          ...item,
          locationStockQty: undefined
        }))
      }
    },

    // 显示物料选择弹窗
    showMaterialSelectModal () {
      this.materialSelectVisible = true
    },

    // 确认物料选择
    handleMaterialSelectConfirm (selectedMaterials) {
      // 添加选中的物料到列表
      selectedMaterials.forEach(material => {
        // 检查是否已存在相同物料
        const existingIndex = this.materialListData.findIndex(item => item.materialCode === material.materialCode)
        if (existingIndex === -1) {
          this.materialListData.push({
            key: Date.now() + Math.random(),
            materialId: material.id, // 保存物料ID
            materialCode: material.materialCode,
            materialName: material.materialName,
            specification: material.specification,
            unit: material.unit,
            quantity: 0
          })
        }
      })
      
      // 关闭弹窗
      this.materialSelectVisible = false
      this.applyLocationStockToMaterialRows()
    },

    // 取消物料选择
    handleMaterialSelectCancel () {
      this.materialSelectVisible = false
    },

    // 删除物料行
    removeMaterialRow (index) {
      this.materialListData.splice(index, 1)
    },

    // 处理数量变化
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
          // 验证物料明细
          if (this.materialListData.length === 0) {
            this.$message.error('请至少添加一条物料明细')
            this.confirmLoading = false
            return
          }
          
          // 查找选中的库位信息
          const location = this.locationList.find(item => item.locationCode === values.locationCode)
          
          // 计算总数量
          const totalQuantity = this.materialListData.reduce((sum, item) => sum + (item.quantity || 0), 0)
          
          // 构建提交数据，按照接口文档格式
          const submitData = {
            id: values.id, // 添加id字段，用于编辑时标识记录
            orderNo: values.orderCode,
            outboundType: '其它出库',
            customer: '',
            outboundDate: new Date().toISOString(),
            status: '0',
            totalQuantity: totalQuantity,
            description: '',
            remark: values.remark,
            details: this.materialListData.map(item => {
              return {
                materialId: item.materialId, // 使用保存的物料ID
                materialCode: item.materialCode,
                materialName: item.materialName,
                specification: item.specification,
                locationId: location ? location.id : null,
                locationCode: values.locationCode,
                locationName: values.locationName,
                quantity: item.quantity,
                unit: item.unit,
                batchNo: '',
                remark: ''
              }
            })
          }
          
          const apiMethod = this.isAdd ? wcsOtherOutboundAdd : wcsOtherOutboundEdit
          apiMethod(submitData).then((res) => {
            if (res.success) {
              this.$message.success(this.isAdd ? '新增成功' : '编辑成功')
              this.visible = false
              this.$emit('ok')
              this.form.resetFields()
              this.materialListData = []
              this.refreshLocationPickerDisplay()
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
      this.selectedLocationId = null
      this.refreshLocationPickerDisplay()
      this.visible = false
    }
  }
}
</script>
