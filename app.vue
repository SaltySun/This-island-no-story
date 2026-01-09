<template>
  <div>
    <NuxtPage />
  </div>
</template>

<style>
/* CSS Reset - 清除浏览器默认样式 */
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  -webkit-text-size-adjust: 100%;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

body {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* 清除列表样式 */
ul,
ol {
  list-style: none;
}

/* 清除链接默认样式 */
a {
  text-decoration: none;
  color: inherit;
}

/* 清除按钮默认样式 */
button {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  cursor: pointer;
  outline: inherit;
}

/* 清除输入框默认样式 */
input,
textarea,
select {
  font: inherit;
  border: none;
  outline: none;
  background: none;
}

/* 清除标题默认样式 */
h1,
h2,
h3,
h4,
h5,
h6 {
  font-size: inherit;
  font-weight: inherit;
  margin: 0;
}

/* 清除段落默认样式 */
p {
  margin: 0;
}

/* 清除图片默认样式 */
img {
  max-width: 100%;
  height: auto;
  display: block;
}

/* 清除表格默认样式 */
table {
  border-collapse: collapse;
  border-spacing: 0;
}

/* 清除引用默认样式 */
blockquote,
q {
  quotes: none;
}

blockquote::before,
blockquote::after,
q::before,
q::after {
  content: '';
  content: none;
}

/* 清除代码默认样式 */
code,
kbd,
samp,
pre {
  font-family: monospace;
  font-size: 1em;
}

/* 清除表单元素默认样式 */
fieldset {
  border: none;
  margin: 0;
  padding: 0;
}

legend {
  padding: 0;
}

/* 清除滚动条默认样式（可选，根据需求） */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(139, 0, 0, 0.5);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(200, 0, 0, 0.6);
}

/* 清除焦点默认样式（可选，根据需求自定义） */
:focus {
  outline: none;
}

:focus-visible {
  outline: 2px solid rgba(212, 175, 55, 0.6);
  outline-offset: 2px;
}
</style>

