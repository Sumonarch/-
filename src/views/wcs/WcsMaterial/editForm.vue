<template>
  <a-modal
    :title="isAdd ? '新增物料' : '编辑物料'"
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
              label="物料名称"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入物料名称" 
                v-decorator="['materialName', {
                  rules: [{required: true, message: '请输入物料名称！'}]
                }]" 
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="物料编码"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入物料编码" 
                v-decorator="['materialCode', {
                  rules: [{required: true, message: '请输入物料编码！'}]
                }]" 
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="规格"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入规格" 
                v-decorator="['specification']" 
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="单位"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入单位" 
                v-decorator="['unit']" 
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="标准箱规"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              extra="件/箱，与主单位一致；用于立库整箱下架/拆零提示，可不填"
            >
              <a-input-number
                v-decorator="['piecesPerCarton', { initialValue: undefined }]"
                :min="0"
                :step="1"
                style="width: 100%"
                placeholder="未维护则不提示整箱倍数"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="24">
            <a-form-item
              label="常用物料"
              :labelCol="{ xs: { span: 24 }, sm: { span: 3 } }"
              :wrapperCol="{ xs: { span: 24 }, sm: { span: 20 } }"
            >
              <a-checkbox v-decorator="['isCommonMaterial', { valuePropName: 'checked', initialValue: false }]">
                勾选后入库自动分配可命中「常用物料就近」等策略（需在策略表中启用）
              </a-checkbox>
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
import { wcsMaterialAdd, wcsMaterialEdit } from '@/api/modular/wcs/WcsMaterial'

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
          materialName: record.materialName,
          materialCode: record.materialCode,
          specification: record.specification,
          unit: record.unit,
          piecesPerCarton: record.piecesPerCarton,
          isCommonMaterial: !!record.isCommonMaterial,
          remark: record.remark
        })
      }, 100)
    },

    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          const apiMethod = this.isAdd ? wcsMaterialAdd : wcsMaterialEdit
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
