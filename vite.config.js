export default {
  server: { host: "0.0.0.0", allowedHosts: true },
  optimizeDeps: {
    include: [
      "three",
      "three/addons/loaders/HDRLoader.js",
      "three/addons/loaders/GLTFLoader.js",
      "three/addons/utils/SkeletonUtils.js",
      "three/addons/utils/BufferGeometryUtils.js",
      "@dimforge/rapier3d-compat",
    ],
  },
  build: {
    chunkSizeWarningLimit: 3400,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("@dimforge")) return "physics";
          if (id.includes("/node_modules/three/")) return "three-engine";
        },
      },
    },
  },
};
