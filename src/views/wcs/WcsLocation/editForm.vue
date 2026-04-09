<template>
  <a-modal
    :title="isAdd ? '新增库位' : '编辑库位'"
    :width="900" 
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
              label="库位编码"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入库位编码" 
                v-decorator="['locationCode', {
                  rules: [{required: true, message: '请输入库位编码！'}]
                }]" 
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="库位名称"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入库位名称" 
                v-decorator="['locationName', {
                  rules: [{required: true, message: '请输入库位名称！'}]
                }]" 
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="库区"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-select
                placeholder="A 左仓 / B 右仓"
                v-decorator="['area', { rules: [{ required: true, message: '请选择库区！' }] }]"
              >
                <a-select-option value="A">A（左仓）</a-select-option>
                <a-select-option value="B">B（右仓）</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="状态"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-select
                placeholder="业务状态"
                v-decorator="['status', { initialValue: '空闲' }]"
              >
                <a-select-option value="空闲">空闲</a-select-option>
                <a-select-option value="占用">占用</a-select-option>
                <a-select-option value="锁定">锁定</a-select-option>
                <a-select-option value="故障">故障</a-select-option>
                <a-select-option value="预留">预留</a-select-option>
                <a-select-option value="满">满</a-select-option>
                <a-select-option value="半空">半空</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="可用标志"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-select v-decorator="['enable', { initialValue: 1 }]">
                <a-select-option :value="1">1 可用</a-select-option>
                <a-select-option :value="0">0 禁用</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="库位类型"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入库位类型" 
                v-decorator="['locationType']" 
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="级别"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入级别"
                v-decorator="['level']"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="24">
            <a-divider orientation="left">堆垛机坐标（库区 A/B 已对应左/右仓；以下与 PLC 一致，出入库审核时下发任务）</a-divider>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="层"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input-number
                :min="1"
                :max="65535"
                style="width: 100%"
                placeholder="层号"
                v-decorator="['stackerLevel']"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="列"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input-number
                :min="1"
                :max="65535"
                style="width: 100%"
                placeholder="列号"
                v-decorator="['stackerColumn']"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="货叉位移"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-select
                allow-clear
                placeholder="1单伸 2双伸"
                v-decorator="['stackerForkStroke']"
              >
                <a-select-option :value="1">1 单伸</a-select-option>
                <a-select-option :value="2">2 双伸</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="接驳线"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-select
                allow-clear
                placeholder="1左线 2右线"
                v-decorator="['stackerConveyorLineId']"
              >
                <a-select-option :value="1">1 左线</a-select-option>
                <a-select-option :value="2">2 右线</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="24">
            <a-divider orientation="left">物理约束与地图坐标（可选，用于上架校验与可视化）</a-divider>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item
              label="最大承重(kg)"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input-number
                :min="0"
                :step="0.01"
                style="width: 100%"
                placeholder="千克"
                v-decorator="['maxWeightKg']"
              />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item
              label="长(mm)"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input-number :min="0" style="width: 100%" v-decorator="['lengthMm']" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item
              label="宽(mm)"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input-number :min="0" style="width: 100%" v-decorator="['widthMm']" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item
              label="高(mm)"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input-number :min="0" style="width: 100%" v-decorator="['heightMm']" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item
              label="容积(mm³)"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input-number :min="0" style="width: 100%" placeholder="可手填或按长×宽×高" v-decorator="['volumeMm3']" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item
              label="库位锁定"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-switch v-decorator="['isLocked', { valuePropName: 'checked', initialValue: false }]" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="锁定类型"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-select
                allow-clear
                placeholder="锁定时可选"
                v-decorator="['lockType']"
              >
                <a-select-option value="人工锁定">人工锁定</a-select-option>
                <a-select-option value="设备故障">设备故障</a-select-option>
                <a-select-option value="盘点锁定">盘点锁定</a-select-option>
                <a-select-option value="维护锁定">维护锁定</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item
              label="地图X"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input-number style="width: 100%" v-decorator="['mapCoordX']" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item
              label="地图Y"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input-number style="width: 100%" v-decorator="['mapCoordY']" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item
              label="地图Z"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input-number style="width: 100%" v-decorator="['mapCoordZ']" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="24">
            <a-form-item
              label="描述"
              :labelCol="{ xs: { span: 24 }, sm: { span: 3 } }"
              :wrapperCol="{ xs: { span: 24 }, sm: { span: 20 } }"
              has-feedback
            >
              <a-textarea
                placeholder="请输入描述" 
                v-decorator="['description']"
                :rows="2"
              />
            </a-form-item>
          </a-col>
        </a-row>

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
</template>

<script>
import { wcsLocationAdd, wcsLocationEdit } from '@/api/modular/wcs/WcsLocation'

export default {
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
      form: this.$form.createForm(this)
    }
  },
  methods: {
    /** 库区 A/B；旧数据仅有堆垛机左右时反推 */
    normalizeAreaForForm (record) {
      let a = record.area
      if (a === 'a' || a === 'A') return 'A'
      if (a === 'b' || a === 'B') return 'B'
      if (a) return a
      if (record.stackerLeftRight === 1) return 'A'
      if (record.stackerLeftRight === 2) return 'B'
      return undefined
    },
    /** 兼容旧数据 status=0/1；新数据为业务状态中文 */
    normalizeStatusForForm (record) {
      const s = record.status
      if (s === '0' || s === '1') return '空闲'
      return s || '空闲'
    },
    add () {
      this.isAdd = true
      this.visible = true
      this.form.resetFields()
      this.$nextTick(() => {
        this.form.setFieldsValue({ status: '空闲', enable: 1 })
      })
    },

    edit (record) {
      this.isAdd = false
      this.visible = true
      setTimeout(() => {
        this.form.setFieldsValue({
          id: record.id,
          locationCode: record.locationCode,
          locationName: record.locationName,
          locationType: record.locationType,
          area: this.normalizeAreaForForm(record),
          level: record.level,
          status: this.normalizeStatusForForm(record),
          lockType: record.lockType,
          enable: record.enable != null ? Number(record.enable) : (record.isEnabled === false ? 0 : 1),
          description: record.description,
          remark: record.remark,
          stackerLevel: record.stackerLevel,
          stackerColumn: record.stackerColumn,
          stackerForkStroke: record.stackerForkStroke,
          stackerConveyorLineId: record.stackerConveyorLineId,
          maxWeightKg: record.maxWeightKg,
          lengthMm: record.lengthMm,
          widthMm: record.widthMm,
          heightMm: record.heightMm,
          volumeMm3: record.volumeMm3,
          mapCoordX: record.mapCoordX,
          mapCoordY: record.mapCoordY,
          mapCoordZ: record.mapCoordZ,
          isLocked: !!record.isLocked
        })
      }, 100)
    },

    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          const payload = { ...values }
          payload.enable = Number(payload.enable)
          const apiMethod = this.isAdd ? wcsLocationAdd : wcsLocationEdit
          apiMethod(payload).then((res) => {
            if (res.success) {
              this.$message.success(this.isAdd ? '新增成功' : '编辑成功')
              this.visible = false
              this.$emit('ok')
              this.form.resetFields()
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
      this.visible = false
    }
  }
}
</script>
