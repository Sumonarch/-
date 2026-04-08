<template>
  <a-modal
    :title="isAdd ? '新增库位' : '编辑库位'"
    :width="600" 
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
              <a-input
                placeholder="请输入库区" 
                v-decorator="['area']" 
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="状态"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-select v-decorator="['status', { initialValue: '1' }]">
                <a-select-option value="1">启用</a-select-option>
                <a-select-option value="0">禁用</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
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
    add () {
      this.isAdd = true
      this.visible = true
      this.form.resetFields()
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
          area: record.area,
          level: record.level,
          status: record.status,
          description: record.description,
          remark: record.remark
        })
      }, 100)
    },

    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          const apiMethod = this.isAdd ? wcsLocationAdd : wcsLocationEdit
          apiMethod(values).then((res) => {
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
