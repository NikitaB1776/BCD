import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, Image } from 'lucide-react';

const ImageUploader = ({ onImageSelect, selectedImage, onClear }) => {
  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      const preview = URL.createObjectURL(file);
      onImageSelect({ file, preview });
    }
  }, [onImageSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.bmp', '.tiff']
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  if (selectedImage) {
    return (
      <div className="relative">
        <div className="border-2 border-gray-200 rounded-xl overflow-hidden">
          <img
            src={selectedImage.preview}
            alt="Selected ultrasound"
            className="w-full h-64 object-contain bg-gray-100"
          />
        </div>
        <button
          onClick={onClear}
          className="absolute top-2 right-2 p-1.5 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition-colors"
        >
          <X size={20} />
        </button>
        <p className="text-sm text-gray-500 mt-2 text-center">
          {selectedImage.file.name}
        </p>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
        isDragActive
          ? 'border-primary-500 bg-primary-50'
          : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
      }`}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
          isDragActive ? 'bg-primary-100' : 'bg-gray-100'
        }`}>
          {isDragActive ? (
            <Image size={32} className="text-primary-600" />
          ) : (
            <Upload size={32} className="text-gray-400" />
          )}
        </div>
        {isDragActive ? (
          <p className="text-primary-600 font-medium">Drop the image here</p>
        ) : (
          <>
            <p className="text-gray-700 font-medium mb-1">
              Drag & drop an ultrasound image here
            </p>
            <p className="text-sm text-gray-500">
              or click to browse (JPEG, PNG, BMP, TIFF - max 10MB)
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default ImageUploader;
