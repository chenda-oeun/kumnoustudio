<script setup lang="ts">
withDefaults(defineProps<{label:string;modelValue:string|number|boolean;type?:string;options?:readonly string[];optionGroups?:readonly {label:string;options:readonly string[]}[];min?:number;max?:number;step?:number;placeholder?:string}>(),{type:'text',step:1})
const emit=defineEmits<{update:[value:string|number|boolean]}>()
function change(e:Event,type:string){
  const el=e.target as HTMLInputElement
  if(type==='checkbox')emit('update',el.checked)
  else if(type==='number'||type==='range'){if(el.value!==''&&Number.isFinite(Number(el.value)))emit('update',Math.max(el.min===''?-Infinity:Number(el.min),Math.min(el.max===''?Infinity:Number(el.max),Number(el.value))))}
  else emit('update',el.value)
}
</script>
<template>
  <label class="field" :class="'field-'+type">
    <span>{{label}}</span>
    <select v-if="options||optionGroups" :value="String(modelValue)" @change="change($event,'text')">
      <optgroup v-for="group in optionGroups" :key="group.label" :label="group.label">
        <option v-for="option in group.options" :key="option" :value="option">{{option}}</option>
      </optgroup>
      <option v-for="option in options" :key="option" :value="option">{{option}}</option>
    </select>
    <textarea v-else-if="type==='textarea'" :value="String(modelValue)" maxlength="2000" @change="change($event,'text')"></textarea>
    <input v-else-if="type==='checkbox'" type="checkbox" :checked="Boolean(modelValue)" @change="change($event,'checkbox')"/>
    <div v-else-if="type==='range'" class="range-field"><input type="range" :min="min" :max="max" :step="step" :value="String(modelValue)" @input="change($event,'range')"/><output aria-hidden="true">{{modelValue}}</output></div>
    <input v-else :type="type" :value="String(modelValue)" maxlength="2000" :min="min" :max="max" :step="step" :placeholder="placeholder" @change="change($event,type)"/>
  </label>
</template>
