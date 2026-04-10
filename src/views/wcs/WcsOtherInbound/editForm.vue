<template>
  <div>
  <a-modal
    :title="isAdd ? '新增其它入库' : '编辑其它入库'"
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



        <a-form-item style="display: none;">
          <a-input v-decorator="['status', { initialValue: '0' }]" />
        </a-form-item>
        <a-form-item style="display: none;">
          <a-input v-decorator="['operator']" />
        </a-form-item>
        <a-form-item style="display: none;">
          <a-input v-decorator="['inboundTime']" />
        </a-form-item>

        <!-- 物料明细列表 -->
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

        <!-- 物料选择弹窗 -->
        <material-select-modal
          :visible="materialSelectVisible"
          @ok="handleMaterialSelectConfirm"
          @cancel="handleMaterialSelectCancel"
        />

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
                :rows="3"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-spin>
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
import { wcsOtherInboundAdd, wcsOtherInboundEdit, wcsOtherInboundGenerateOrderNo } from '@/api/modular/wcs/WcsOtherInbound'
import { wcsLocationList } from '@/api/modular/wcs/WcsLocation'
import materialSelectModal from '@/views/wcs/WcsMaterial/selectModal'
import locationSelectModal from '@/views/wcs/WcsLocation/locationSelectModal'

export default {
  components: {
    materialSelectModal,
    locationSelectModal
  },
  data () {
    return {
      labelCol: {
        xs: { span: 24 },
        sm: { span: 6 }
      },
      wrapperCol: {
        xs: { span: 24 },
        sm: { span: 16 }
      },
      visible: false,
      confirmLoading: false,
      isAdd: false,
      form: this.$form.createForm(this),
      locationList: [],
      materialListData: [],
      materialColumns: [
        {
          title: '序号',
          dataIndex: 'index',
          width: 60,
          customRender: (text, record, index) => index + 1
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
          scopedSlots: { customRender: 'action' }
        }
      ],
      // 物料选择弹窗相关
      materialSelectVisible: false,
      locationSelectModalVisible: false,
      locationPickerLabel: '',
      boundLocationCode: ''
    }
  },
  mounted () {
    this.getLocationList()
  },
  methods: {
    add () {
      this.isAdd = true
      this.visible = true
      this.form.resetFields()
      this.materialListData = []
      this.refreshLocationPickerDisplay()
      // 每次打开弹窗都刷新库位，避免新增库位后下拉不更新
      this.getLocationList()
      // 生成单号
      wcsOtherInboundGenerateOrderNo().then((res) => {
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
            inboundTime: record.inboundTime,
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

    handleLocationClearPick () {
      this.form.setFieldsValue({
        locationCode: undefined,
        locationName: '',
        area: ''
      })
      this.handleLocationChange(undefined)
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = false
    },

    handleLocationModalCancel () {
      this.locationSelectModalVisible = false
    },

    clearLocationSelection () {
      this.form.setFieldsValue({
        locationCode: undefined,
        locationName: '',
        area: ''
      })
      this.handleLocationChange(undefined)
      this.refreshLocationPickerDisplay()
    },

    // 显示物料选择弹窗
    showMaterialSelectModal () {
      // 显示弹窗
      this.materialSelectVisible = true
    },

    // 取消物料选择
    handleMaterialSelectCancel () {
      this.materialSelectVisible = false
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

    handleLocationChange (locationCode) {
      if (!locationCode) {
        this.form.setFieldsValue({
          locationName: '',
          area: ''
        })
        this.refreshLocationPickerDisplay()
        return
      }
      const location = this.locationList.find(item => item.locationCode === locationCode)
      if (location) {
        this.form.setFieldsValue({
          locationName: location.locationName,
          area: location.area
        })
      }
      this.refreshLocationPickerDisplay()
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
          
          // 查找选中的库位信息（未选则审核时自动分配）
          const location = values.locationCode
            ? this.locationList.find(item => item.locationCode === values.locationCode)
            : null

          // 计算总数量
          const totalQuantity = this.materialListData.reduce((sum, item) => sum + (item.quantity || 0), 0)
          
          // 构建提交数据，按照接口文档格式
          const submitData = {
            id: values.id, // 添加id字段，用于编辑时标识记录
            orderNo: values.orderCode,
            inboundType: '其它入库',
            supplier: '',
            inboundDate: new Date().toISOString(),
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
                locationCode: location ? values.locationCode : null,
                locationName: location ? values.locationName : null,
                quantity: item.quantity,
                unit: item.unit,
                batchNo: '',
                remark: ''
              }
            })
          }
          

          
          const apiMethod = this.isAdd ? wcsOtherInboundAdd : wcsOtherInboundEdit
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
      this.refreshLocationPickerDisplay()
      this.visible = false
    }
  }
}
</script>
