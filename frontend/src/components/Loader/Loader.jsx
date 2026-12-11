import React from 'react'
import '../../styles/Loader.scss'

const Loader = ({ text = 'Loading MEETORA...' }) => {
    return (
        <div className='loader-container' role="status" aria-live="polite">
            <div className='meetora-loader'>
                <div className='meetora-spinner'>
                    <div className='spinner-ring' />
                    <svg className='home-mark' viewBox='0 0 24 24' width='22' height='22' aria-hidden='true'>
                        <path d='M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5z' />
                    </svg>
                </div>
                {text && <p className='loading-text'>{text}</p>}
            </div>
        </div>
    )
}

export default Loader
